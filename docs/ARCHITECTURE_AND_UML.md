# SeedLink – System Architecture & UML Documentation

This document explains all architecture and UML diagrams stored in `docs/diagrams/`. Every diagram was derived directly from the existing SeedLink source code on branch `feature/ai-assistant`.

---

## 1. System Architecture Diagram

- **File:** [system-architecture.mmd](diagrams/system-architecture.mmd)
- **Purpose:** Shows the three-tier MERN architecture, external integrations, middleware pipeline, and file storage split.
- **Verified Code Links:**
  - Frontend proxy (`/api` and `/uploads` → `http://localhost:5000`): `frontend/vite.config.js`
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `x-powered-by` disabled), CORS, raw-body webhook route mounted before `express.json()`, and 11 route modules: `backend/server.js`
  - Public product uploads (`/uploads/products`) vs. private license storage (`backend/uploads/licenses`): `backend/middleware/uploadMiddleware.js`
  - External integrations: `backend/utils/razorpayUtils.js`, `backend/services/aiService.js`, `backend/utils/emailUtils.js`

## 2. UML Use Case Diagram

- **File:** [use-case-diagram.mmd](diagrams/use-case-diagram.mmd)
- **Purpose:** Maps implemented use cases for the three human actors (`Farmer`, `Supplier`, `Admin`) and two external actors (`Razorpay Test Gateway`, `OpenAI API`).
- **Scope Note:** Unimplemented features (Farmer profile editing, Admin license download, Admin product delete, user directory, fake-product reporting) are intentionally excluded so the diagram reflects actual code.

## 3. UML Class Diagram

- **File:** [class-diagram.mmd](diagrams/class-diagram.mmd)
- **Purpose:** Represents all 10 Mongoose models, key attributes, methods (`User.comparePassword`), and cardinalities (`1-to-1`, `1-to-many`, `many-to-many` snapshots).
- **Verified Models:** `User`, `Product`, `Cart`, `CheckoutSubmission`, `Order`, `Payment`, `Delivery`, `Invoice`, `WebhookEvent`, `AIConversation` in `backend/models/`.

## 4. UML Sequence Diagrams

### 4.1 User Authentication
- **File:** [sequence-authentication.mmd](diagrams/sequence-authentication.mmd)
- **Verified Flow:** Portal-specific login (`POST /api/auth/{role}/login`) guarded by `authRateLimiter` (20 req/15 min), bcrypt check, role verification, `HttpOnly`/`SameSite=Lax` JWT cookie (`seedlink_token`), session validation via `GET /api/auth/me` (`protect`), and logout cookie clearing.

### 4.2 Supplier Registration & Verification
- **File:** [sequence-supplier-verification.mmd](diagrams/sequence-supplier-verification.mmd)
- **Verified Flow:** Multipart upload via `uploadSupplierLicense` (strict MIME + extension check, max 5 MB, private disk folder), account saved with `approvalStatus: 'pending'`, `requireApprovedSupplier` blocking product CRUD with `403`, and Admin updating status via `PATCH /api/auth/admin/suppliers/:id/status`.

### 4.3 Farmer Product Purchase
- **File:** [sequence-product-purchase.mmd](diagrams/sequence-product-purchase.mmd)
- **Verified Flow:** Approved-only product browsing & normalized comparison, live stock-checked cart additions, and atomic MongoDB transaction in `POST /api/orders/checkout` (idempotency check via `CheckoutSubmission`, conditional stock decrement, multi-supplier order split, unified `Payment`, isolated `Delivery` per order, and cart clear).

### 4.4 Razorpay Payment, Webhook & Refund
- **File:** [sequence-payment.mmd](diagrams/sequence-payment.mmd)
- **Verified Flow:** Trusted server-side `amountInPaise` calculation, `orders.create` via Razorpay Test Mode SDK (returning only public `keyId`), HMAC-SHA256 verification (`POST /api/payments/verify`), cancellation/failure recording (`POST /api/payments/failure`), raw-body idempotent webhook processing (`POST /api/payments/webhook` via `WebhookEvent`), and admin full/partial refund with `refundLockAt` protection (`POST /api/payments/:paymentId/refund`).

## 5. UML Activity Diagram – Farmer Purchase Workflow

- **File:** [activity-purchase-workflow.mmd](diagrams/activity-purchase-workflow.mmd)
- **Purpose:** Traces decision points from browsing and optional unit-price comparison through cart validation, transactional checkout, COD vs. Razorpay branches, retry/switch fallback, delivery tracking, order completion, and PDF invoice download.
