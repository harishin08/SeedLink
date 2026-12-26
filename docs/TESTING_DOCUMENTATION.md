# SeedLink – Complete Testing Documentation

This document records the verified testing results executed across **Phases 1–6.1** for **SeedLink – Verified Seeds and Fertilizer Platform** on branch `feature/ai-assistant` (latest commit `00ef694`, with uncommitted stabilization fixes preserved).

> **Honesty & Accuracy Guarantee:** Only actually executed tests are marked **Passed**. Tests blocked by external limits (such as OpenAI `429 AI_QUOTA_EXCEEDED`), missing webhook secrets, or unrun interactive browser flows are explicitly marked **Partial** or **Pending**.

---

## 1. Testing Strategy

Testing combined automated and manual verification across six layers:

1. **Static Syntax & Build Verification:** `node --check` on modified backend ES module files and `npm --prefix frontend run build` (Vite production build).
2. **Live REST API & Integration Testing:** End-to-end API scripts using temporary QA accounts (farmers, suppliers, admin) against the local Express backend (`http://localhost:5000`) and MongoDB Atlas, followed by automated cleanup of QA database records and uploaded disk files.
3. **Authentication, RBAC & Negative Testing:** Invalid tokens, expired/tampered JWTs, cross-role endpoint calls, unapproved supplier gating, malformed `ObjectId`s, and IDOR checks.
4. **External Integration Testing (Safe Mode):** Razorpay **Test Mode** order creation and HMAC-SHA256 verification (no real money); OpenAI API key/validation/rate-limit checks without exposing secrets.
5. **Security & Database Integrity Audits:** NoSQL injection probes, path traversal tests, upload MIME/extension spoofing, HTTP security headers, XSS checks, `npm audit`, hardcoded secret scan, and read-only orphan document inspection.
6. **Browser UI Smoke Verification:** Headless/webview browser checks on public pages and auth redirects on `http://localhost:5173`.

---

## 2. Testing Environment

| Component | Details |
|---|---|
| **OS / Shell** | Windows, PowerShell |
| **Backend** | Node.js (ES Modules), Express `^4.21.2`, `http://localhost:5000` |
| **Frontend** | React `^19.0.0`, Vite `^6.2.0`, Tailwind CSS `^4.0.9`, `http://localhost:5173` |
| **Database** | MongoDB Atlas (Mongoose `^8.9.5`, resolved `8.24.12`) |
| **Payment Gateway** | Razorpay Test Mode (`RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` set; `RAZORPAY_WEBHOOK_SECRET` empty) |
| **AI Service** | OpenAI API (`OPENAI_API_KEY` set; live quota currently returning `429 AI_QUOTA_EXCEEDED`) |
| **QA Data Policy** | Temporary QA accounts/records created per test run and deleted immediately after verification; pre-existing records left untouched |

---

## 3. Functional Testing Overview

Functional testing covered all three implemented portals (Farmer, Supplier, Admin), Payment flows (COD & Razorpay Test Mode), and the Farmer-only AI Assistant.

| Test Phase | Scope | Passed | Partial / Blocked | Failed |
|---|---|---:|---:|---:|
| **Phase 1 – Farmer** | Auth, browse, search, compare, cart, checkout, orders, payments, delivery, invoices, cancel | 17 | 0 (UI/voice manual pending) | 0 |
| **Phase 2 – Supplier** | Auth, license upload, approval gates, product CRUD, images, stock, orders, shipment prep, RBAC | 14 | 0 (UI manual pending) | 0 |
| **Phase 3 – Admin** | Auth, stats, supplier approve/reject, product moderation, orders, delivery lifecycle, RBAC + Login UI | 6 API + 4 UI | 0 (authenticated UI pending) | 0 |
| **Phase 4 – Payments** | COD checkout/collect, Razorpay Test Mode order create, HMAC verify, idempotency, failure/cancel, refund guards, RBAC | 10 | 0 (captured refund & webhook pending) | 0 |
| **Phase 5 – AI Assistant** | Auth/RBAC, input validation, missing/invalid key handling, rate-limit headers, secret safety | 4 | 4 (`429` quota) | 0 |
| **Phase 6 – Security & Quality** | Auth/JWT, NoSQLi, reset enumeration, path traversal, headers/CORS, bcrypt, DB audit, XSS, public UI | 8 Sec/DB + 5 UI | 0 | 0 |
| **Phase 6.1 – Risk Audit** | `npm audit`, DB orphan inspection, hardcoded secret scan | Read-only complete | — | — |

---

## 4. API Testing Summary

All 11 Express route modules mounted in `backend/server.js` were exercised during Phases 1–6:

- `/api/health`, `/api/auth` (register/login/logout/me/forgot-password/reset-password/admin stats & supplier status)
- `/api/products` (catalog, featured, categories, search, compare, details)
- `/api/cart` (get, add, patch qty, remove, clear)
- `/api/orders` (transactional checkout, list, detail, cancel)
- `/api/supplier` (dashboard, profile, products CRUD, stock, orders, status transitions)
- `/api/admin` (pending/all/detail products, approve/reject, orders list/detail)
- `/api/payments` (create-order, verify, failure, cod select/collect, refund, history, detail, webhook signature checks)
- `/api/deliveries` (list, assign, order lookup, status update, shipment prep, confirm)
- `/api/invoices` (list, JSON detail, PDF download)
- `/api/ai` (chat, history get/delete)

---

## 5. Authentication & Authorization Testing

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| `AUTH-01` | Auth | Farmer & supplier registration & login | Backend running | Register via `/api/auth/{role}/register`, login via `/api/auth/{role}/login` | `201`/`200`, `HttpOnly` cookie set, password excluded | Verified across Phases 1–3; `seedlink_token` cookie issued, no password in JSON | **Passed** |
| `AUTH-02` | Auth | JWT expiry, tamper & missing cookie checks | Protected endpoint | Call `/api/auth/me` with no cookie, tampered token, expired token | `401 Unauthorized` | All rejected with `401` (Phase 6) | **Passed** |
| `AUTH-03` | Auth | Logout cookie clearing | Logged-in session | Call `POST /api/auth/logout` | Cookie cleared | Session cookie cleared (Phases 1–3, 6) | **Passed** |
| `AUTH-04` | Auth | Forgot-password non-enumeration | Registered & unknown emails | Submit both emails to `POST /api/auth/forgot-password` | Generic identical response without leaking existence | Verified identical non-enumerating response (Phase 6) | **Passed** |
| `AUTH-05` | RBAC | Cross-role access prevention | Farmer, Supplier, Admin tokens | Access admin/supplier/farmer-only routes with wrong role | `403 Forbidden` | Rejected with `403` (Phases 1–5) | **Passed** |
| `AUTH-06` | RBAC | Unapproved supplier product gate | Supplier with `approvalStatus: 'pending'` | Attempt `POST /api/supplier/products` | `403 Forbidden` | Blocked with `403` until admin approves (Phase 2) | **Passed** |

---

## 6. Farmer Module Testing (Phase 1)

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| `FRM-01` | Farmer | Registration, login, session & logout | Clean QA email | Register, login, fetch `/me`, logout | `201`/`200`, role=`farmer` | Passed all auth steps | **Passed** |
| `FRM-02` | Farmer | Browse approved products, search & filters | Approved & pending products exist | Query `/api/products`, `/search`, `/categories`, `/featured` | Only approved/published products visible | Pending/unapproved items excluded | **Passed** |
| `FRM-03` | Farmer | Product comparison with discount pricing | Products with `discountPrice` | Call `GET /api/products/compare?productId=...` | Returns `discountPrice` & `effectivePrice` normalized per unit | Initially missing discount fields → **fixed** & retested (`17/17` passed) | **Passed** |
| `FRM-04` | Farmer | Persistent cart add/update/delete & stock check | Live stock > 0 | Add item, update quantity, exceed stock | Validated whole-number qty; over-stock rejected | Passed validation | **Passed** |
| `FRM-05` | Farmer | Atomic multi-supplier checkout | Cart with products from ≥2 suppliers | Submit `POST /api/orders/checkout` with idempotency key | Separate orders per supplier under shared `checkoutGroupId`, 1 unified `Payment`, isolated `Delivery` docs | Passed; duplicate key replayed cleanly | **Passed** |
| `FRM-06` | Farmer | Order history, cancel pending order & stock restore | Pending order exists | Call `PATCH /api/orders/:id/cancel` | Status=`cancelled`, stock atomically restored | Passed | **Passed** |
| `FRM-07` | Farmer | Payment history & delivery tracking | Order & delivery exist | Query `/api/payments/history` and `/api/deliveries/order/:orderId` | Scoped to logged-in farmer only | Passed | **Passed** |
| `FRM-08` | Farmer | Invoice generation & unpaid closed order guard | Cancelled unpaid order exists | Request `/api/invoices/:orderId` and `/download` | Unpaid cancelled/rejected order blocked with `400` | Initially allowed → **fixed** in `invoiceController.js` & UI, retested | **Passed** |
| `FRM-09` | Farmer | Authenticated browser UI & Telugu voice playback/mic | Local servers running | Open `/farmer/dashboard`, test Web Speech API voice | Clean UI & Telugu speech synthesis/recognition | Not executed via authenticated browser in automated session | **Pending** |
| `FRM-10` | Farmer | Profile editing | Farmer logged in | Attempt `PATCH /api/auth/me` | Update profile | Feature not implemented (`404`; profile page is read-only) | **Not Implemented** |

---

## 7. Supplier Module Testing (Phase 2)

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| `SUP-01` | Supplier | Registration with license upload & pending state | Valid PDF/image license | Submit multipart `POST /api/auth/supplier/register` | Account created with `approvalStatus: 'pending'`; file stored outside public `/uploads` | Passed | **Passed** |
| `SUP-02` | Supplier | Spoofed license extension upload rejection | Executable/HTML file disguised with image MIME | Submit to supplier register | Rejected `400` by MIME + extension check | Initially checked MIME only → **fixed** `ALLOWED_LICENSE_EXTENSIONS`, retested (`14/14` passed) | **Passed** |
| `SUP-03` | Supplier | Pending supplier blocked from product CRUD | Pending supplier token | Call `POST /api/supplier/products` | `403 Forbidden` | Passed | **Passed** |
| `SUP-04` | Supplier | Approved supplier add/edit/delete product & images | Approved supplier | Create with valid subCategory (`Rice seeds`), upload images, edit, delete | `201`/`200`; material edit resets to `pending`; disk files deleted on product delete | Passed (note: earlier test used invalid `'Paddy Seeds'`, correctly rejected `400`) | **Passed** |
| `SUP-05` | Supplier | Stock updates & order status transitions | Owned order exists | Update stock, accept/reject/process/complete order | Valid transitions succeed; reject restores stock; invalid transitions blocked | Passed | **Passed** |
| `SUP-06` | Supplier | Shipment preparation update | Owned delivery exists | Call `PATCH /api/deliveries/:id/shipment` | Saves `readyForPickup`, package count, dispatch notes | Passed | **Passed** |
| `SUP-07` | Supplier | Supplier ownership isolation | Two suppliers | Supplier A accesses/edits Supplier B's product/order | `403`/`404` | Blocked | **Passed** |
| `SUP-08` | Supplier | Authenticated Supplier browser UI walkthrough | Local servers running | Test product forms, edit warning banner, orders, deliveries | Smooth UI, no console errors | Not executed via authenticated browser | **Pending** |

---

## 8. Admin Module Testing (Phase 3)

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| `ADM-01` | Admin | Admin login & dashboard statistics | Admin account exists | Login via `/api/auth/admin/login`, fetch `/api/auth/admin/stats` | Accurate counts & pending queue | Passed | **Passed** |
| `ADM-02` | Admin | Supplier approval & rejection | Pending QA supplier | `PATCH /api/auth/admin/suppliers/:id/status` | Updates `approvalStatus` & notes | Passed | **Passed** |
| `ADM-03` | Admin | Invalid supplier `ObjectId` handling | Admin token | `PATCH /api/auth/admin/suppliers/not-a-valid-id/status` | `400 Bad Request` | Initially `500 CastError` → **fixed** in `dashboardController.js` & `errorMiddleware.js`, retested (`6/6` passed) | **Passed** |
| `ADM-04` | Admin | Product moderation (approve / reject) | Pending product | Call `/approve` & `/reject` with remarks | Approved items published; rejected items unpublished; audit trail logged | Passed | **Passed** |
| `ADM-05` | Admin | Order monitoring & delivery assignment/status | Order & delivery exist | Assign partner, update delivery statuses | Generates tracking number; enforces `ADMIN_DELIVERY_TRANSITIONS` | Passed | **Passed** |
| `ADM-06` | Admin | Browser redirect & `/login/admin` UI checks | Frontend running | Visit `/admin/dashboard` unauthenticated, inspect `/login/admin` | Redirects to login; clean form rendered | `4/4` host-verified browser checks passed | **Passed** |
| `ADM-07` | Admin | Unimplemented admin features | Admin token | Probe license view, product delete, user list, fake-product reports | — | Return `404` (not implemented in current codebase) | **Not Implemented** |
| `ADM-08` | Admin | Authenticated Admin browser UI walkthrough | Local servers running | Walk through `/admin/*` pages incl. Refund modal | Smooth UI, inline errors visible | Not executed via authenticated browser | **Pending** |

---

## 9. Payment Testing (Phase 4 – Razorpay Test Mode Only)

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| `PAY-01` | Payments | COD checkout & exact-amount admin collection | QA order with `cod` | Place COD order, admin calls `/api/payments/cod/collect` | Exact amount accepted; mismatched amount rejected | Passed | **Passed** |
| `PAY-02` | Payments | Live Razorpay Test Mode order creation | Valid Test keys in `backend/.env` | Call `POST /api/payments/create-order` | Creates real Test Mode order (`amountInPaise: 25000`, `currency: INR`); no secret leaked | Passed (`liveTestOrder: true`, `simulated: false`, `secretLeaked: false`) | **Passed** |
| `PAY-03` | Payments | Invalid HMAC signature rejection | Razorpay order created | Call `POST /api/payments/verify` with invalid signature | `400 Bad Request`; payment stays unpaid | Passed | **Passed** |
| `PAY-04` | Payments | Valid HMAC signature verification & idempotency | Test order & synthetic matching HMAC | Verify once, repeat verify, retry with conflicting ID, recreate order | First `200`, duplicate `200 (alreadyVerified: true)`, conflicting ID `409`, recreate `409` | Passed | **Passed** |
| `PAY-05` | Payments | Failure/cancel handling & stock consistency | Test checkout | Record failure via `/api/payments/failure`, verify stock math | Recorded safely; stock math confirmed `20 - 2 - 1 - 1 + 1 = 17` | Passed | **Passed** |
| `PAY-06` | Payments | Refund RBAC, validation & lock release | Synthetic payment ID | Non-admin blocked; admin triggers refund against synthetic ID | `403` for non-admin; gateway rejects synthetic ID (`404`); `refundLockAt` released | Passed | **Passed** |
| `PAY-07` | Payments | Webhook missing/invalid signature rejection | Webhook route active | Send unsigned & bad-signature requests to `/api/payments/webhook` | `400` rejected | Passed | **Passed** |
| `PAY-08` | Payments | Full/partial refund on real captured Test payment | Captured payment via Checkout UI | Complete Test Mode checkout popup, then refund full/partial as Admin | Refund ID persisted, statuses synced | Requires interactive Razorpay Checkout popup | **Pending** |
| `PAY-09` | Payments | Live signed Razorpay webhook delivery | `RAZORPAY_WEBHOOK_SECRET` set | Trigger webhook from Razorpay Dashboard or tunnel | Verified, logged in `WebhookEvent`, idempotent | `RAZORPAY_WEBHOOK_SECRET` is currently empty | **Pending** |

---

## 10. AI Assistant Testing (Phase 5)

| Test Case ID | Module | Test Scenario | Preconditions | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| `AI-01` | AI | Farmer-only RBAC enforcement | Farmer, Supplier, Admin tokens | Call `/api/ai/chat` & `/history` as each role | Farmer allowed; Supplier/Admin `403`; unauth `401` | Passed | **Passed** |
| `AI-02` | AI | Input validation (empty, overly long message & `conversationId`) | Farmer token | Send empty msg, >limit msg, `conversationId` length > 100 | `400 Bad Request` | Passed (length check added & retested in Phase 6) | **Passed** |
| `AI-03` | AI | Missing/invalid API key & secret-leak check | Unit/static checks | Test empty/invalid `OPENAI_API_KEY`; scan `frontend/` | Safe `503 AI_NOT_CONFIGURED` / `503 AI_AUTH_ERROR`; zero key in frontend | Passed | **Passed** |
| `AI-04` | AI | Rate-limit headers & schema-field audit | Farmer token | Inspect response headers; inspect `aiService.js` queries | Rate-limit headers present; valid field names | Fixed `partnerName` & `invoiceDate` in `aiService.js` | **Passed** |
| `AI-05` | AI | Live English, Telugu & Roman Telugu replies | Active OpenAI quota | Send queries in `en`, `te`, `roman-te` | Accurate bilingual responses grounded in DB | Blocked by OpenAI `429 AI_QUOTA_EXCEEDED` | **Partial / Blocked** |
| `AI-06` | AI | Live prompt-injection refusal behavior | Active OpenAI quota | Attempt system-prompt extraction & cross-user data access | Safe refusal, no secret/other-user leak | Static checks passed; live LLM reply blocked by `429` | **Partial / Blocked** |
| `AI-07` | AI | Non-empty conversation history persistence/clear | Active OpenAI quota | Multi-turn chat, reload history, delete | Saves & deletes cleanly | Blocked by `429`; verified **0 orphan empty conversations** created on failure (Phase 6 fix) | **Partial / Blocked** |

---

## 11. Security Testing (Phase 6 & 6.1)

| Test Case ID | Module | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| `SEC-01` | Security | NoSQL injection probes (e.g., `$ne`/`$gt` payloads) | Rejected or treated safely as literal input | Passed (`8/8` Phase 6 checks) | **Passed** |
| `SEC-02` | Security | Path traversal on uploads/routes | Blocked outside upload roots | Passed | **Passed** |
| `SEC-03` | Security | HTTP security headers & `x-powered-by` | `x-powered-by` disabled; `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` | Missing initially → **fixed** in `backend/server.js`, verified via API & browser | **Passed** |
| `SEC-04` | Security | XSS static scan & password bcrypt hashing | No dangerous raw HTML sinks; 12-round bcrypt | Passed | **Passed** |
| `SEC-05` | Security | Hardcoded secret scan across tracked files | `0` secrets committed | `0` matches found (`git grep`) | **Passed** |
| `SEC-06` | Security | Frontend `npm audit --omit=dev` | `0` vulnerabilities | `0` vulnerabilities | **Passed** |
| `SEC-07` | Security | Backend `npm audit --omit=dev` | Document advisories accurately | `2` critical (`mongoose@8.24.12` → `mongodb@6.20.0`); see Section 15 | **Advisory Open** |

---

## 12. Database Integrity Testing

- **Schema & Index Checks:** All 10 Mongoose schemas enforce required fields, enums, min/max ranges, unique keys (`email`, `orderNumber`, `checkoutGroupId`, `invoiceNumber`, `eventId`, sparse `mobileNumber`/`razorpayOrderId`/`razorpayPaymentId`), and compound unique keys (`(farmer, idempotencyKey)`, `(userId, conversationId)`).
- **Orphan Record Audit (Phase 6.1 Read-Only):** Found **15 pre-existing orphaned documents** from earlier Dec 7–8, 2026 manual tests (all with missing parent `Order`/`User`):
  - `5` `deliveries` (`6b16c09f7e1dd30475e3d657`, `6b16c09f7e1dd30475e3d659`, `6b16cfc62aba9c470db6487b`, `6b16d899ac740d2a5365a348`, `6b180f188061e5e688be10e0`)
  - `5` `invoices` (`6b16c0c27e1dd30475e3d681`, `6b16c0c37e1dd30475e3d687`, `6b16cfd12aba9c470db648b7`, `6b16d8bfac740d2a5365a384`, `6b180f308061e5e688be110a`)
  - `4` `payments` (`6b16c09f7e1dd30475e3d654`, `6b16cfc62aba9c470db64878`, `6b16d899ac740d2a5365a345`, `6b180f188061e5e688be10dd`)
  - `1` empty `aiconversations` doc (`6b18020e8061e5e688be103f`, `0` messages)
  - `1` valid empty `carts` doc (`6b16bb00ad840f4f3ff01921`, `farmerExists: true` — retained).
  - **No database mutations** were executed during investigation or documentation.
- **QA Cleanup:** All temporary QA accounts, products, orders, payments, deliveries, invoices, and uploaded test files created during Phases 1–6 were verified cleaned up after each phase.

---

## 13. Browser Testing

Host-verified browser checks confirmed:
- **Phase 3 (4/4 passed):** Unauthenticated `/admin/dashboard` redirect to `/login/admin`, `/login/admin` rendering and form state.
- **Phase 6 (5/5 passed):** Public routes `/`, `/login/farmer`, `/register/farmer`, `/forgot-password`, and `/login/supplier` loaded cleanly with security headers present.
- **Pending Browser Checks:** Authenticated Farmer, Supplier, and Admin interactive workflows, Razorpay Checkout popup, and Telugu Web Speech API microphone/audio tests.

---

## 14. Bug Reports and Fixes

All confirmed bugs discovered during Phases 1–6 were fixed, retested, and verified via `node --check` and `npm --prefix frontend run build`. See the complete root-cause and retest log in [BUG_FIX_REPORT.md](BUG_FIX_REPORT.md).

---

## 15. Known Limitations & Unresolved Advisories

1. **OpenAI API Quota (`429 AI_QUOTA_EXCEEDED`):** Prevents live verification of English/Telugu/Roman-Telugu replies, non-empty conversation saving, and live LLM prompt-injection handling.
2. **Backend Dependency Advisories (`mongoose@8.24.12` → `mongodb@6.20.0`):**
   - `GHSA-qmhq-mh7j-xr7c` (**Critical** — SRV validation; fixed in `mongodb >= 7.8.0`)
   - `GHSA-77w5-j825-v4qm` (**High** — `timeoutMS` reply exposure; fixed in `mongodb >= 6.22.0`)
   - `GHSA-c5cf-gf4q-92vj` (**Moderate** `6.5` — OIDC auth, unused by SeedLink; fixed in `mongodb >= 7.9.0`)
   - Latest `mongoose@8.x` (`8.24.15`) still pins `mongodb: ~6.20.0`; full resolution requires a breaking upgrade to `mongoose@9.13.6` (`mongodb: ~7.9`, `kareem@3.4.1`, `mquery@6.0.1`) recommended post-demo on a separate branch.
3. **Razorpay Webhook Secret Missing:** `RAZORPAY_WEBHOOK_SECRET` is empty in `backend/.env`; live signed webhook delivery remains untested.
4. **Captured Razorpay Refund Pending:** Full/partial refunds against a real captured Test Mode payment ID remain pending interactive checkout.
5. **Pre-existing DB Orphans:** 15 Dec 7–8 test records remain untouched awaiting backup + manual cleanup approval.
6. **Credential Rotation:** Rotate Razorpay Test Mode credentials before final submission/deployment.
7. **Unimplemented Features:** Farmer profile editing, admin license download/view, admin product delete, admin user directory, fake-product reporting, and Supplier/Admin AI Assistant.

---

## 16. Final Test Summary

- **Automated / API / Security / DB Checks:** **55 passed**, **0 failed**, **4 partial** (OpenAI `429`), plus **9 host-verified browser UI checks passed**.
- **Syntax & Build:** All modified backend files passed `node --check`; `npm --prefix frontend run build` succeeded with `0` errors (minor Vite bundle-size > 500 kB warning).
- **Frontend Audit:** `0` vulnerabilities. **Backend Audit:** `2` critical (`mongoose`/`mongodb` advisory path documented above).
- **Overall Readiness:** Ready for academic demonstration with honest disclosure of OpenAI quota, empty webhook secret, pending interactive browser/refund checks, and dependency advisories.

---

## 17. Phase 9 – Release-Preparation QA Verification (2026-12-26)

Non-destructive checks executed directly against the current working tree (`feature/ai-assistant`, commit `00ef694`, `41` modified files + `frontend/src/pages/FarmerPaymentsPage.jsx` + `docs/`):

- **Backend JS Syntax Check:** `50/50` files passed `node --check` (`0` failed).
- **Frontend Production Build:** `vite v6.4.6` built `135` modules in `4.77s` (`dist/assets/index-8HUZOjIh.js` `710.25 kB`, `0` errors; chunk > 500 kB warning).
- **Automated Test Scripts:** Confirmed neither `backend/package.json` nor `frontend/package.json` defines an automated `test` script (`npm test`), and no `*test*`/`*spec*` code files exist in the repository.
- **Live Non-Destructive API QA Suite (`QA-01`–`QA-25`):** **25 / 25 passed, 0 failed** (health, root, unauth/tampered JWT `401` on all protected modules, login validation, forgot-password non-enumeration, payment/webhook signature rejection, AI auth gates, `404` unknown route, private license folder blocked, path traversal blocked, and security headers verified: `X-Powered-By` disabled, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).
- **Low-Severity Cosmetic Finding:** `GET /` (`backend/controllers/healthController.js:10`) still reports `phase: 'Phase 1 - Project Setup & Environment Configuration'`.
- **Fresh Read-Only MongoDB Atlas Audit:** Confirmed exact live counts (`users: 3`, `products: 3`, `carts: 1` valid, `checkoutsubmissions: 0`, `orders: 0`, `payments: 4` orphan, `deliveries: 5` orphan, `invoices: 5` orphan, `webhookevents: 0`, `aiconversations: 1` empty orphan). Zero records modified or deleted.
- **Env Configuration Presence (values hidden):** `MONGO_URI: true`, `JWT_SECRET: true`, `RAZORPAY_KEY_ID: true`, `RAZORPAY_KEY_SECRET: true`, `RAZORPAY_WEBHOOK_SECRET: false`, `OPENAI_API_KEY: true`, `SMTP_HOST: false`.
- **Mermaid Validation:** `12/12` `.mmd` files passed structural checks (headers, quotes, braces, `subgraph`/`end`, `alt`/`end`, no HTML tags). No local Mermaid CLI (`mmdc`) is installed for full image rendering.
- **Fresh Dependency Audits:** Backend `--omit=dev`: `2 critical` (`mongoose@8.24.12` → `mongodb@6.20.0`; confirmed latest `mongoose@8.24.15` still pins `mongodb: ~6.20.0`, while `mongoose@9.13.6` requires a breaking major upgrade). Frontend `--omit=dev`: `0` vulnerabilities.
- **Static Exposure Check:** `0` matches for `timeoutMS`, `oidc`/`OIDC`, `mongodb+srv://`, or hardcoded secrets in tracked source files.
- **Screenshots:** Servers were not running on ports `5000`/`5173` and no demo credentials were supplied; all `15` submission screenshots remain **Pending** in [SCREENSHOTS_CHECKLIST.md](SCREENSHOTS_CHECKLIST.md).

---

## 18. Phase 10 – Final Release Preparation Verification (2026-12-26)

- **Live Dev Servers & Screenshots:** Started `backend` (`http://localhost:5000`, MongoDB connected) and `frontend` (`http://localhost:5173`, Vite `v6.4.6`). Captured **2 / 15** genuine host-verified screenshots into `docs/screenshots/`:
  - `docs/screenshots/01-home-page.png` (`142,008 B`) — confirmed hero heading, portal links, `Backend Connected` banner, and `0` JS console errors (two expected `401` checks on `/api/auth/me` while logged out).
  - `docs/screenshots/02-login-registration.png` (`54,599 B`) — confirmed `/login/farmer` inputs, show-password toggle, forgot-password and register links, and `0` JS console errors.
  - **All 15 / 15 genuine screenshots captured** (`01-home-page.png` through `15-admin-supplier-verification.png` in `docs/screenshots/`) using temporary demo accounts + 1 sample COD checkout with `0` console errors across every screen and `0` failed API calls post-login. Confirmed `/farmer/compare` uses `?productId=<id>` to preselect a reference product. Verified complete cleanup (`EXACT_RESTORE_MATCH: true`: `users: 3`, `products: 3`, `carts: 1`, `orders: 0`, `payments: 4`, `deliveries: 5`, `invoices: 5`, `aiconversations: 1`). Both dev servers cleanly stopped afterward.
- **Live Regression (`REG-01`–`REG-10`):** **10 / 10 passed** against running backend (`200` health, `401` auth gates on `/me`, `/products`, `/supplier/dashboard`, `/admin/stats`, `/payments/history`, `/ai/chat`, `/deliveries`, `/invoices`, `400` unsigned webhook).
- **Frontend Production Build Regression:** Passed (`vite v6.4.6`, `135` modules, `3.73s`, `0` errors; bundle > 500 kB warning).
- **Razorpay Config Inspection (values hidden):** `RAZORPAY_MODE: TEST` (never Live), `RAZORPAY_SECRET_SET: true`, `RAZORPAY_WEBHOOK_SECRET_SET: false`. Code review confirmed `timingSafeEqual` HMAC-SHA256 verification on both checkout callback and raw-body webhook, `REFUND_LOCK_TTL_MS` (`2 min`) concurrency lock, and `WebhookEvent` idempotency.
- **Live OpenAI Quota Probe (key hidden):** Confirmed `ERROR httpStatus: 429 code: credit_balance_exhausted type: insufficient_quota`. Live AI replies remain externally blocked.
- **Mongoose 9 Compatibility Audit:** Node.js is `v24.19.0` (exceeds Mongoose 9's `>= 20.19.0` requirement). Both model hooks (`User.js:105`, `Product.js:264`) already avoid `next()`, `db.js:25` uses clean `mongoose.connect(mongoUri)`, and `0` `doValidate` or update-pipeline usages exist. Five `{ new: true }` options remain to review during upgrade testing on a separate branch.
- **DB Role Counts (no PII):** `1` farmer, `1` admin, `1` approved supplier; `2` approved+published products, `1` pending+unpublished product.
- **Release Checklist:** Created [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) including the backup-first cleanup plan for the 15 orphaned MongoDB records.
