# SeedLink – Final-Year Project Demonstration Guide

This guide provides a structured walkthrough for presenting and demonstrating **SeedLink – Verified Seeds and Fertilizer Platform** during your final-year CSE viva/review.

> **Branch:** `feature/ai-assistant` | **Repository:** <https://github.com/harishin08/SeedLink>
> **Note:** Replace `<placeholder>` team/guide fields in [README.md](../README.md) before final submission.

---

## 1. Project Introduction

**SeedLink** is a full-stack MERN marketplace connecting **Farmers**, **Suppliers**, and **Administrators** to ensure access to authentic, verified agricultural seeds and fertilizers. It combines supplier license verification, admin product moderation, unit-price comparison, atomic multi-supplier checkout, Razorpay Test Mode & COD payments, delivery tracking, PDF invoicing, and a bilingual (Telugu & English) farmer-only AI Assistant.

---

## 2. Problem Statement

Farmers frequently face:
- Counterfeit, expired, or uncertified seeds and fertilizers.
- Difficulty comparing prices across inconsistent package sizes (`g`, `kg`, `mL`, `L`, `packet`, `bag`).
- Lack of accessible Telugu-language tools to browse verified inputs, track orders, and download receipts.
- Absence of centralized verification and audit trails across suppliers, listings, payments, and deliveries.

---

## 3. Objectives

1. Enforce **verified-only supply** via mandatory supplier license uploads and admin approval of both suppliers and products.
2. Enable **normalized price comparison** accounting for discounted pricing (`effectivePrice`).
3. Ensure **reliable transactional checkout** with idempotency keys, atomic stock decrements, and automatic multi-supplier order splitting.
4. Support **Razorpay Test Mode online payments**, **COD**, **webhook idempotency**, and **full/partial refunds**.
5. Provide **end-to-end delivery tracking** and **PDFKit invoice generation**.
6. Improve accessibility with **bilingual UI labels**, **Web Speech API voice controls**, and a **farmer-only AI Assistant**.
7. Implement **role-based access control (RBAC)**, `HttpOnly` JWT cookies, upload validation, and HTTP security headers.

---

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React `^19.0.0`, Vite `^6.2.0`, React Router DOM `^7.18.7`, Tailwind CSS `^4.0.9` |
| **Backend** | Node.js (ES Modules), Express.js `^4.21.2`, Mongoose `^8.9.5` (resolved `8.24.12`), `bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`, `multer`, `pdfkit`, `nodemailer` |
| **Database** | MongoDB Atlas (10 Mongoose models, transactions, unique & text indexes) |
| **Payments** | Razorpay SDK (`^2.9.8`, **Test Mode only**) + HMAC-SHA256 verification |
| **AI Assistant** | OpenAI SDK (`^7.71.0`, default model `gpt-4o-mini`) + Web Speech API |

---

## 5. System Architecture Summary

- **Three-tier MERN design** with Vite dev proxy (`/api`, `/uploads` → `http://localhost:5000`).
- **Security middleware pipeline:** `x-powered-by` disabled, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, CORS, auth/AI rate limiters, raw-body webhook route mounted **before** `express.json()`.
- **Storage split:** Product images served publicly from `/uploads/products/`; supplier licenses isolated outside static serving (`backend/uploads/licenses/`).
- **Detailed Diagrams:** See [ARCHITECTURE_AND_UML.md](ARCHITECTURE_AND_UML.md), [DATABASE_DOCUMENTATION.md](DATABASE_DOCUMENTATION.md), and [DFD_DOCUMENTATION.md](DFD_DOCUMENTATION.md).

---

## 6. Live Setup Before Demo

1. **Terminal 1 (Backend):**
   ```bash
   cd backend
   npm run dev
   ```
   Confirm `MongoDB connected successfully` and `http://localhost:5000`.
2. **Terminal 2 (Frontend):**
   ```bash
   cd frontend
   npm run dev
   ```
   Open `http://localhost:5173`.
3. **Prepare Demo Accounts:** Have one pre-created demo Farmer, one approved Supplier (plus optionally one pending Supplier), and one Admin account ready — do not expose `.env` during screen share.

---

## 7. Demonstration Sequence (Role by Role)

### 7.1 Farmer Workflow (~3 minutes)
1. Open `/` and log in via `/login/farmer`.
2. Show the bilingual **Farmer Dashboard** (`/farmer/dashboard`) and Telugu voice button.
3. Open **Products** (`/farmer/products`), apply search/filter/sort, and note that only approved & published products appear.
4. Open **Compare** (`/farmer/compare`) to highlight normalized unit pricing and `effectivePrice` (with strikethrough regular price).
5. Add products from two suppliers to **Cart** (`/farmer/cart`), adjust quantity, and proceed to **Checkout** (`/farmer/checkout`).
6. Show the split orders under a single `checkoutGroupId`, order history (`/farmer/orders`), **Delivery Tracking** (`/farmer/deliveries`), **Payment History** (`/farmer/payments`), and **PDF Invoice** download (`/farmer/invoices`).

### 7.2 Supplier Workflow (~2 minutes)
1. Briefly explain supplier registration (`/register/supplier`) with license upload (`.pdf`/image, max 5 MB, stored privately, starts as `pending`).
2. Log in via `/login/supplier` with an approved supplier.
3. Show **Supplier Dashboard** (`/supplier/dashboard`) stats and low-stock indicators.
4. Show **Products** (`/supplier/products`) and note that material edits reset listings to `pending` re-approval.
5. Open **Orders** (`/supplier/orders`), demonstrate status transitions (`pending` → `accepted` → `processing` → `completed`), and show **Shipment Prep** (`/supplier/deliveries`).

### 7.3 Admin Workflow (~2 minutes)
1. Log in via `/login/admin`.
2. Show live counts and pending supplier queue on **Admin Dashboard** (`/admin/dashboard`).
3. Approve/reject a pending supplier (explain that license files are stored privately outside `/uploads`).
4. Open **Pending Products** (`/admin/products/pending`) and approve/reject a product with remarks (audit trail logged).
5. Show **Orders** (`/admin/orders`), **Deliveries** (`/admin/deliveries` partner assignment & tracking number), and **Payments** (`/admin/payments` COD collection & Refund modal).

### 7.4 Payment Workflow (~1.5 minutes)
1. Highlight **COD** selection and exact-amount Admin collection.
2. Demonstrate **Razorpay Test Mode** order creation (never use real cards or live keys).
3. Explain server-side trusted `amountInPaise` calculation, HMAC-SHA256 verification, duplicate-verify idempotency, raw-body webhook handler, and `refundLockAt` protection against double refunds.

### 7.5 AI Assistant Demonstration (~1 minute)
1. Open `/farmer/ai` as a Farmer (explain why Supplier/Admin receive `403` by design).
2. Show the language selector (`auto`, Telugu `te`, English `en`, Roman Telugu `roman-te`) and voice controls.
3. Explain the backend MongoDB tool scoping (approved catalog + logged-in farmer's own orders/deliveries/invoices only) and safe error handling.
4. *Heads-up for Viva:* If OpenAI quota (`429 AI_QUOTA_EXCEEDED`) is still active, show the graceful error state honestly (no app crash, no leaked key, no orphan empty `AIConversation` created).

---

## 8. Testing Results to Cite

From [TESTING_DOCUMENTATION.md](TESTING_DOCUMENTATION.md) and [BUG_FIX_REPORT.md](BUG_FIX_REPORT.md):
- **55 passed, 0 failed, 4 partial (OpenAI `429`)** across Phases 1–6 API/security/DB suites, plus **9 host-verified browser UI checks passed**.
- **12 bugs fixed and retested** (comparison discount pricing, unpaid closed-order invoice guard, misleading UI buttons, configurable pagination label, license extension check, edit approval banner, `CastError` → `400`, payment-failed redirect, inline refund error, AI field-name fixes, orphan empty AI conversation fix, HTTP security headers).
- **Frontend build:** Passed (`0` errors). **Frontend audit:** `0` vulnerabilities. **Hardcoded secrets:** `0`.

---

## 9. Limitations (Be Transparent During Viva)

1. Live OpenAI replies are currently blocked by external quota (`429 AI_QUOTA_EXCEEDED`).
2. `RAZORPAY_WEBHOOK_SECRET` is not yet configured, so live signed webhook delivery is pending.
3. Full/partial Razorpay refunds still need one end-to-end test against a real captured Test Mode payment ID.
4. Backend `npm audit` reports `2` critical advisories in `mongoose@8.24.12` → `mongodb@6.20.0` (fix requires breaking upgrade to `mongoose@9.13.6`, planned post-demo on a separate branch).
5. Unimplemented future-scope features: Farmer profile editing, admin license download endpoint, admin product delete, admin user directory, and fake-product reporting.
6. 15 pre-existing orphaned DB documents from Dec 7–8 test runs are documented and await backup + manual cleanup approval.

---

## 10. Future Enhancements

- Upgrade to `mongoose@9.x` on a dedicated branch to clear `mongodb@6.20.0` advisories.
- Add admin private-license preview/download with strict RBAC and audit logging.
- Implement farmer profile editing, admin user directory, and fake-product reporting workflow.
- Configure `RAZORPAY_WEBHOOK_SECRET` and active OpenAI credits for live end-to-end verification.
- Add automated CI pipeline (syntax check, build, API integration tests, dependency audit).
- Expand regional language support beyond Telugu and English.
- Add low-stock alerts/notifications (email/SMS/WhatsApp) for suppliers and order updates for farmers.

---

## 11. Conclusion

SeedLink delivers a secure, end-to-end verified agricultural inputs marketplace tailored to farmers' practical needs—combining supplier verification, product moderation, fair price comparison, atomic multi-supplier checkout, payment/refund safeguards, delivery tracking, PDF invoicing, and bilingual accessibility. Thorough phase-by-phase testing verified core backend integrity, resolved 12 confirmed bugs, and honestly documented remaining external blockers and future work.
