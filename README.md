# SeedLink – Verified Seeds and Fertilizer Platform

**SeedLink** is a full-stack MERN web application designed to connect farmers with verified suppliers of agricultural seeds and fertilizers. The platform helps reduce counterfeit and low-grade agricultural inputs through supplier verification, administrator product moderation, unit-price comparison, atomic multi-supplier checkout, Razorpay & Cash on Delivery (COD) payments, delivery tracking, PDF invoicing, and a farmer-only bilingual (Telugu & English) AI Assistant.

> **Branch:** `feature/ai-assistant` | **Status:** Phases 1–6.1 testing & bug fixes completed (uncommitted working tree pending review).
>
> **Repository:** <https://github.com/harishin08/SeedLink>

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Problem Statement](#problem-statement)
3. [Objectives](#objectives)
4. [Key Features](#key-features)
5. [User Roles](#user-roles)
6. [Technology Stack](#technology-stack)
7. [System Architecture & Folder Structure](#system-architecture--folder-structure)
8. [Prerequisites](#prerequisites)
9. [Installation & Setup](#installation--setup)
10. [Environment Configuration](#environment-configuration)
11. [Running the Application](#running-the-application)
12. [API Overview](#api-overview)
13. [Database Overview](#database-overview)
14. [Testing Results & Verification](#testing-results--verification)
15. [Known Limitations & Open Risks](#known-limitations--open-risks)
16. [Screenshots](#screenshots)
17. [Team Members & Project Guide](#team-members--project-guide)
18. [License](#license)

---

## Project Overview

SeedLink provides three dedicated, role-protected portals—**Farmer**, **Supplier**, and **Admin**—backed by a single RESTful Express.js API and MongoDB Atlas database. Every supplier must upload a business license document and receive administrator approval before managing products, and every product listing must pass administrator moderation before appearing to farmers.

---

## Problem Statement

Farmers frequently face counterfeit, expired, or poor-quality seeds and fertilizers, opaque pricing across inconsistent package sizes, and a lack of simple Telugu-language digital tools to compare products, track orders, and verify receipts. Traditional agricultural supply workflows also lack centralized approval checks and audit trails for sellers and product listings.

---

## Objectives

- Build a **verified digital marketplace** where only admin-approved suppliers and admin-approved products are visible to farmers.
- Provide **normalized price comparison** (per `kg` or `L`, accounting for `discountPrice`) so farmers can compare products across different package sizes.
- Implement **safe, atomic multi-supplier checkout** with idempotency protection and concurrency-safe stock deduction/restoration.
- Integrate **Razorpay Test Mode** online payments (with HMAC-SHA256 signature & webhook verification), **Cash on Delivery (COD)**, and **full/partial refunds**.
- Offer **end-to-end delivery tracking** and **on-demand PDF invoice generation**.
- Improve accessibility for Telugu-speaking farmers using **bilingual UI labels**, **Web Speech API voice input/output**, and a **farmer-only SeedLink AI Assistant**.
- Enforce **role-based access control (RBAC)**, `HttpOnly` JWT cookies, input validation, upload restrictions, and baseline HTTP security headers.

---

## Key Features

### Implemented Features

- **Authentication & RBAC**
  - Separate registration/login portals for Farmers and Suppliers, plus Admin login (no public admin registration).
  - Passwords hashed with `bcrypt` (12 salt rounds).
  - JWT stored in `HttpOnly`, `SameSite=Lax` cookies (`seedlink_token`) with Bearer token fallback.
  - Forgot-password and reset-password workflow (non-enumerating email response, SHA-256 hashed 15-minute expiring token, optional SMTP via `nodemailer`).
  - Rate limiting on auth endpoints (`20` requests per `15` minutes per IP).
- **Farmer Marketplace (Bilingual: Telugu & English)**
  - Visual agricultural dashboard with photo cards and Telugu voice guidance banners (`Web Speech API`).
  - Browse approved & published Seeds and Fertilizers, filter by category/sub-category/brand/price/stock, sort, paginate, and search with live suggestions.
  - Normalized unit price comparison (`/farmer/compare`) displaying effective/discounted pricing.
  - Persistent MongoDB shopping cart with whole-number and live stock validation.
  - Atomic multi-supplier checkout splitting under a shared `checkoutGroupId` with idempotency keys (`CheckoutSubmission`).
  - Order history, order detail view, and pending-order cancellation with atomic stock restoration.
  - Payment history (`/farmer/payments`), Razorpay Test Mode checkout, COD selection, payment success/failed screens, and refund status display.
  - 6-step delivery tracking timeline and farmer receipt confirmation (`out_for_delivery` / `delivered`).
  - Invoice preview modal and PDF invoice download (`pdfkit`).
- **Supplier Portal**
  - Registration with mandatory business license upload (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.webp`; max 5 MB; stored privately outside public static routes).
  - Supplier dashboard with product counts, low-stock alerts, and audit activity.
  - Profile viewing and editing (`/supplier/profile`) without ability to self-approve or alter role.
  - Approved-supplier product CRUD, up to 5 product image uploads (max 3 MB each), stock updates, and automatic re-approval reset on material edits.
  - Order fulfilment transitions (`pending` → `accepted` / `rejected` with stock restore → `processing` → `completed`).
  - Shipment preparation (`readyForPickup`, package count, weight & dispatch notes) and tracking view.
- **Admin Control Center**
  - Live MongoDB dashboard statistics and pending supplier approval queue (approve/reject with notes).
  - Product moderation queue (inspect, approve with certification metadata, reject with remarks, full audit trail).
  - Read-only platform order monitoring with search and date-range filters.
  - Payment monitoring, exact-amount COD collection recording, and full/partial Razorpay refund initiation with lock & idempotency protection.
  - Delivery management (assign partner, personnel, contact, auto-generated `SLTRK-*` tracking number, ETA, validated status transitions, failed attempts, and delivery confirmation).
- **SeedLink AI Assistant (Farmer-Only)**
  - OpenAI Responses API (`gpt-4o-mini` by default) with live MongoDB tool calling scoped strictly to approved catalog items and the logged-in farmer's orders, deliveries, cart, and invoices.
  - Language support for `auto`, Telugu (`te`), English (`en`), and Roman Telugu (`roman-te`), plus browser voice input/output.
  - Persistent conversation history (`AIConversation`), per-user rate limiting (`AI_RATE_LIMIT`), and safe error mapping when API keys are missing, invalid, rate-limited, or timed out.

### Features Not Currently Implemented

- Farmer profile editing UI & API (Farmer Profile page is currently read-only).
- Admin endpoint/UI to view or download private supplier license documents (only original filename is displayed).
- Admin product deletion endpoint (Admin can reject/unpublish products, not delete them).
- Admin user management directory (dashboard shows aggregate counts and pending suppliers only).
- Fake product reporting / moderation workflow.
- AI Assistant for Suppliers or Admins (intentionally restricted to Farmers).

---

## User Roles

| Role | Access Portal(s) | Capabilities |
| :--- | :--- | :--- |
| **Farmer** | `/register/farmer`, `/login/farmer`, `/farmer/*` | Browse/search/compare approved products, manage cart, place multi-supplier orders, pay via Razorpay Test Mode or COD, track deliveries, confirm receipt, download invoices, cancel pending orders, view payment history, and use SeedLink AI. |
| **Supplier** | `/register/supplier`, `/login/supplier`, `/supplier/*` | Register with license document, manage profile, view dashboard/orders/deliveries. Once **approved by Admin**: create/edit/delete products, upload images, update stock, accept/reject/process orders, and prepare shipments. |
| **Admin** | `/login/admin`, `/admin/*` | View platform statistics, approve/reject supplier accounts, approve/reject products, monitor all orders, record COD collections, initiate Razorpay refunds, assign delivery partners, and manage delivery status transitions. |

---

## Technology Stack

- **Frontend:** React `^19.0.0`, Vite `^6.2.0`, React Router DOM `^7.18.7`, Tailwind CSS `^4.0.9` (`@tailwindcss/vite`)
- **Backend:** Node.js (ES Modules), Express.js `^4.21.2`, Mongoose `^8.9.5`, `cors`, `cookie-parser`, `dotenv`, `express-rate-limit`
- **Database:** MongoDB Atlas (transactions supported for checkout, cancellation, payments, refunds, and delivery updates)
- **Authentication & Security:** `jsonwebtoken`, `bcrypt` (12 salt rounds), HTTP-only cookies, custom security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Powered-By` disabled)
- **File Uploads & Documents:** `multer` (disk storage), `pdfkit` (invoice PDF generation)
- **Integrations:** Razorpay Node SDK `^2.9.8` (Test Mode), OpenAI Node SDK `^7.71.0`, `nodemailer` (optional SMTP)
- **Browser APIs:** Web Speech API (`SpeechSynthesis` & `SpeechRecognition` for Telugu/English voice features)
- **Tooling:** Nodemon `^3.1.9`, Git & GitHub, VS Code

---

## System Architecture & Folder Structure

### High-Level Flow

```text
React + Vite Frontend (localhost:5173)
        │  (/api & /uploads proxied via vite.config.js)
        ▼
Express.js REST API (localhost:5000)
   ├── Security headers, CORS, Raw-body webhook parser, JSON parser, Cookies
   ├── Auth/RBAC middleware (protect, authorizeRoles, requireApprovedSupplier)
   ├── Rate limiters (authRateLimiter, aiRateLimiter) & Multer upload guards
   ├── Controllers & Services (Orders, Payments, Deliveries, Invoices, AI)
   └── Integrations: Razorpay API (Test Mode) | OpenAI API | SMTP (optional)
        │
        ▼
MongoDB Atlas (10 Mongoose Collections)
```

### Folder Structure

```text
SeedLink/
├── backend/
│   ├── config/             # db.js (MongoDB Atlas connection)
│   ├── controllers/        # 14 controllers (auth, product, supplier, admin, cart, order, payment, delivery, invoice, ai, dashboard, health)
│   ├── middleware/         # authMiddleware, roleMiddleware, errorMiddleware, rateLimitMiddleware, aiRateLimit, uploadMiddleware
│   ├── models/             # 10 Mongoose models (User, Product, Cart, Order, CheckoutSubmission, Payment, Delivery, Invoice, WebhookEvent, AIConversation)
│   ├── routes/             # 11 Express route modules mounted under /api
│   ├── scripts/            # createAdmin.js
│   ├── services/           # aiService.js (OpenAI Responses API + MongoDB tool calling)
│   ├── uploads/            # products/ (served statically), licenses/ (private, not served)
│   ├── utils/              # emailUtils, orderUtils, razorpayUtils, tokenUtils, validationUtils
│   ├── .env.example        # Safe placeholder template
│   ├── package.json
│   └── server.js           # App entry point
├── frontend/
│   ├── public/             # seedlink-icon.svg, assets/farmer/*.jpg
│   ├── src/
│   │   ├── components/     # Reusable layouts, forms, modals, badges, chat widget, voice button
│   │   ├── context/        # AuthContext.jsx, CartContext.jsx
│   │   ├── pages/          # 40 page components across Public, Farmer, Supplier, and Admin portals
│   │   ├── services/       # api.js (centralized fetch client with credentials: 'include')
│   │   ├── utils/          # farmerVisuals, formValidation, productHelpers, speechRecognition, teluguSpeech
│   │   ├── App.jsx         # Client-side routes & ProtectedRoute role guards
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js      # Dev server proxy (/api & /uploads -> localhost:5000)
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB Atlas** cluster (replica set required for multi-document transactions)
- **Razorpay Test Mode** account (Key ID & Key Secret for online payments; Webhook Secret for webhooks)
- **OpenAI API** account & API key with available quota (for SeedLink AI Assistant)
- **Git**

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/harishin08/SeedLink.git
cd SeedLink
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

```bash
cd ../frontend
npm install
```

### 4. Create the Backend Environment File

Copy `backend/.env.example` to `backend/.env` and fill in your own credentials (never commit `backend/.env`).

```bash
# From the repository root (PowerShell)
Copy-Item backend\.env.example backend\.env
```

### 5. Create the Initial Admin Account

After setting `MONGO_URI`, `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env`:

```bash
cd backend
npm run create-admin
```

---

## Environment Configuration

All secrets are stored strictly in `backend/.env` (excluded via `.gitignore`). Do **not** expose secrets in frontend code or commit real values to `backend/.env.example`.

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `PORT` | Optional | Backend HTTP port (default: `5000`) |
| `MONGO_URI` | Yes | MongoDB Atlas connection string |
| `CLIENT_URL` | Optional | Allowed frontend CORS origin (default: `http://localhost:5173`) |
| `JWT_SECRET` | Yes | Long random string used to sign JWT cookies |
| `JWT_EXPIRES_IN` | Optional | JWT lifetime (default: `7d`) |
| `COOKIE_SECURE` | Optional | Set `true` in HTTPS/production (default: `false` locally) |
| `ADMIN_NAME` | Script only | Name used by `npm run create-admin` |
| `ADMIN_EMAIL` | Script only | Email used by `npm run create-admin` |
| `ADMIN_PASSWORD` | Script only | Password used by `npm run create-admin` |
| `SMTP_HOST` | Optional | SMTP host for forgot-password emails |
| `SMTP_PORT` | Optional | SMTP port (default: `587`) |
| `SMTP_USER` | Optional | SMTP username |
| `SMTP_PASS` | Optional | SMTP password |
| `EMAIL_FROM` | Optional | Sender address for password reset emails |
| `RAZORPAY_KEY_ID` | For online pay | Razorpay Test Mode public Key ID (sent to frontend Checkout) |
| `RAZORPAY_KEY_SECRET` | For online pay | Razorpay Test Mode secret (server-side only) |
| `RAZORPAY_WEBHOOK_SECRET` | For webhooks | Razorpay webhook HMAC-SHA256 signing secret (server-side only) |
| `OPENAI_API_KEY` | For AI | OpenAI API key (server-side only) |
| `OPENAI_MODEL` | Optional | OpenAI model name (default: `gpt-4o-mini`) |
| `AI_MAX_MESSAGES` | Optional | Max history messages sent to AI (default: `20`, capped at `50`) |
| `AI_RATE_LIMIT` | Optional | Max AI requests per user per 15 min (default: `20`) |

> **Frontend env note:** `frontend/src/services/api.js` reads optional `VITE_API_BASE_URL` (defaults to `/api`, proxied to `http://localhost:5000` by `frontend/vite.config.js`).

---

## Running the Application

Open two terminal windows:

### Terminal 1 – Backend Server

```bash
cd backend
npm run dev      # Development mode (nodemon)
# or:
npm start        # Production mode
```

Expected output:

```text
MongoDB connected successfully: <your-cluster-host>
SeedLink backend server running on http://localhost:5000
```

### Terminal 2 – Frontend Development Server

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser. To build the frontend for production:

```bash
cd frontend
npm run build
```

---

## API Overview

### Health & Authentication (`/api`, `/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Root API welcome status |
| `GET` | `/api/health` | Public | Backend health check |
| `POST` | `/api/auth/farmer/register` | Public | Register a new farmer account |
| `POST` | `/api/auth/farmer/login` | Public | Farmer login (email or mobile; rate limited) |
| `POST` | `/api/auth/supplier/register` | Public | Register supplier with license file upload |
| `POST` | `/api/auth/supplier/login` | Public | Supplier login (email or mobile; rate limited) |
| `POST` | `/api/auth/admin/login` | Public | Admin login (rate limited) |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |
| `POST` | `/api/auth/forgot-password` | Public | Request expiring reset link (non-enumerating) |
| `POST` | `/api/auth/reset-password` | Public | Reset password with valid token |
| `GET` | `/api/auth/admin/stats` | Admin | Live user counts & pending supplier queue |
| `PATCH` | `/api/auth/admin/suppliers/:id/status` | Admin | Approve, reject, or reset supplier status |
| `GET` | `/api/auth/supplier/product-access-check` | Approved Supplier | Verify supplier approval gate |

### Farmer Marketplace, Cart & Orders (`/api/products`, `/api/cart`, `/api/orders`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Farmer / Admin | Paginated catalog with filters & sorting |
| `GET` | `/api/products/featured` | Farmer / Admin | Featured seeds, fertilizers, verified & recent items |
| `GET` | `/api/products/categories` | Farmer / Admin | Category taxonomy, counts & brands |
| `GET` | `/api/products/search` | Farmer / Admin | Search products (`suggestionsOnly=true` supported) |
| `GET` | `/api/products/compare` | Farmer / Admin | Normalized unit-price comparison (`effectivePrice`) |
| `GET` | `/api/products/:id` | Farmer / Admin | Product details, unit pricing & reviews |
| `GET` | `/api/cart` | Farmer | Get persistent shopping cart |
| `POST` | `/api/cart/items` | Farmer | Add product to cart (stock validated) |
| `PATCH` | `/api/cart/items/:productId` | Farmer | Update cart item quantity (`0` removes) |
| `DELETE` | `/api/cart/items/:productId` | Farmer | Remove item from cart |
| `DELETE` | `/api/cart` | Farmer | Clear shopping cart |
| `POST` | `/api/orders/checkout` | Farmer | Atomic multi-supplier order placement |
| `GET` | `/api/orders` | Farmer | Farmer order history with filters |
| `GET` | `/api/orders/:id` | Farmer | Single order detail (ownership checked) |
| `PATCH` | `/api/orders/:id/cancel` | Farmer | Cancel pending order & restore stock |

### Supplier & Admin Management (`/api/supplier`, `/api/admin`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/supplier/dashboard` | Supplier | Supplier product stats & audit activity |
| `GET` / `PUT` | `/api/supplier/profile` | Supplier | View or update permitted profile fields |
| `GET` | `/api/supplier/products` | Supplier | List supplier's own products |
| `GET` | `/api/supplier/products/:id` | Supplier | View single owned product |
| `POST` | `/api/supplier/products` | Approved Supplier | Create product with up to 5 images (enters as `pending`) |
| `PUT` | `/api/supplier/products/:id` | Approved Supplier | Edit product (material edits reset to `pending`) |
| `PATCH` | `/api/supplier/products/:id/stock` | Approved Supplier | Update stock quantity |
| `DELETE` | `/api/supplier/products/:id` | Approved Supplier | Delete product & uploaded image files |
| `GET` | `/api/supplier/orders` | Supplier | List supplier's orders |
| `GET` | `/api/supplier/orders/:id` | Supplier | Single supplier order detail |
| `PATCH` | `/api/supplier/orders/:id/status` | Supplier | Accept, reject (restores stock), process, or complete order |
| `GET` | `/api/admin/products/pending` | Admin | Pending product moderation queue |
| `GET` | `/api/admin/products` | Admin | All products with counts & filters |
| `GET` | `/api/admin/products/:id` | Admin | Full product review details |
| `PATCH` | `/api/admin/products/:id/approve` | Admin | Approve & publish product |
| `PATCH` | `/api/admin/products/:id/reject` | Admin | Reject product with remarks |
| `GET` | `/api/admin/orders` | Admin | Read-only platform order monitoring |
| `GET` | `/api/admin/orders/:id` | Admin | Single order audit details |

### Payments, Deliveries, Invoices & AI (`/api/payments`, `/api/deliveries`, `/api/invoices`, `/api/ai`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/payments/create-order` | Farmer | Create Razorpay Test Mode order |
| `POST` | `/api/payments/verify` | Farmer | Verify HMAC-SHA256 signature & mark paid |
| `POST` | `/api/payments/failure` | Farmer | Record cancelled or failed payment attempt |
| `POST` | `/api/payments/cod/select` | Farmer | Select or switch unpaid checkout to COD |
| `POST` | `/api/payments/cod/collect` | Admin | Record exact COD collection |
| `POST` | `/api/payments/:paymentId/refund` | Admin | Initiate full/partial Razorpay refund |
| `GET` | `/api/payments/history` | Farmer / Admin | Role-scoped payment & refund history |
| `GET` | `/api/payments/:checkoutGroupId` | Farmer / Admin | Payment details for checkout group |
| `POST` | `/api/payments/webhook` | Razorpay Webhook | Raw-body HMAC-SHA256 idempotent webhook handler |
| `GET` | `/api/deliveries` | Farmer / Supplier / Admin | Role-scoped delivery list |
| `POST` | `/api/deliveries/assign` | Admin | Assign partner, personnel, tracking & ETA |
| `GET` | `/api/deliveries/order/:orderId` | Farmer / Supplier / Admin | Delivery record for an order |
| `GET` | `/api/deliveries/:id` | Farmer / Supplier / Admin | Single delivery record |
| `PATCH` | `/api/deliveries/:id/status` | Admin | Update delivery status (validated transitions) |
| `PATCH` | `/api/deliveries/:id/shipment` | Supplier | Update shipment readiness & package details |
| `PATCH` | `/api/deliveries/:id/confirm` | Admin / Farmer | Confirm delivery or farmer receipt |
| `GET` | `/api/invoices` | Farmer / Supplier / Admin | Role-scoped invoice list |
| `GET` | `/api/invoices/:orderId` | Farmer / Supplier / Admin | Single order invoice (blocks unpaid cancelled/rejected) |
| `GET` | `/api/invoices/:orderId/download` | Farmer / Supplier / Admin | Download PDF invoice |
| `POST` | `/api/ai/chat` | Farmer | Send message to SeedLink AI (rate limited) |
| `GET` | `/api/ai/history` | Farmer | Retrieve farmer's AI conversation history |
| `DELETE` | `/api/ai/history` | Farmer | Clear farmer's AI conversation history |

---

## Database Overview

SeedLink uses **10 Mongoose models** on MongoDB Atlas:

| Model (`Collection`) | Purpose & Key Relationships |
| :--- | :--- |
| `User` (`users`) | Farmers, Suppliers, and Admins; stores `bcrypt` password hash, reset token metadata, and `supplierDetails` (business info, private `licenseDocument`, `approvalStatus`). Unique indexes on `email` and sparse `mobileNumber`. |
| `Product` (`products`) | Seed/Fertilizer listings linked to `supplier` (`User`), pricing (`price`, `discountPrice`), `packageSize`/`unit`, `stockQuantity`, images, `verificationStatus`, `isPublished`, `approvalInfo`, `reviews`, and `auditTrail`. |
| `Cart` (`carts`) | One persistent shopping cart per `farmer` (`unique: true`) containing `product` references and validated safe-integer quantities. |
| `Order` (`orders`) | Supplier-scoped orders grouped by `checkoutGroupId`, with immutable farmer/supplier/item snapshots, `paymentMethod`, `paymentStatus`, `deliveryAddress`, `codCollection`, and `statusHistory`. |
| `CheckoutSubmission` (`checkoutsubmissions`) | Tracks `(farmer, idempotencyKey)` uniquely to prevent duplicate concurrent checkout submissions. |
| `Payment` (`payments`) | Unified payment record per `checkoutGroupId`, Razorpay IDs, signature verification flag, `codCollections`, `refunds` array, `refundLockAt`, and `statusHistory`. |
| `Delivery` (`deliveries`) | One delivery record per `order` (`unique: true`), partner/personnel details (`partnerName`, `assignedPerson`, `partnerContact`), `trackingNumber`, `shipmentPreparation`, `attempts`, confirmations, and `history`. |
| `Invoice` (`invoices`) | One invoice per `order` (`unique: true`), unique `invoiceNumber`, farmer/supplier snapshots, itemized totals, payment status, and `invoiceDate`. |
| `WebhookEvent` (`webhookevents`) | Unique `eventId` store ensuring idempotent Razorpay webhook processing. |
| `AIConversation` (`aiconversations`) | Per-user (`userId`) AI chat history keyed by unique `(userId, conversationId)`, storing messages, language, and product/order snapshots. |

---

## Testing Results & Verification

Testing was executed across Phases 1–6.1 using live API test suites (with automatic cleanup of QA records and uploaded files), host-verified browser checks on `http://localhost:5173`, `node --check` syntax checks, and `vite build`.

| Phase | Scope | Result | Key Fixes Applied |
| :--- | :--- | :--- | :--- |
| **Phase 1 – Farmer** | Auth, browsing, search, comparison, cart, checkout, orders, payments, delivery, invoices, cancel | **17 / 17 API tests passed** | Included `discountPrice`/`effectivePrice` in `/products/compare` & UI; blocked direct invoices for unpaid cancelled/rejected orders; fixed "Pay Now" / "Invoice PDF" button guards; made `Pagination` label configurable. |
| **Phase 2 – Supplier** | Auth, license upload, approval gates, product CRUD, images, stock, orders, shipment prep, RBAC | **14 / 14 API tests passed** | Added file extension validation to license uploads (`uploadMiddleware.js`); hid Invoice PDF link on unpaid closed orders; added approval warning banner on `SupplierEditProductPage`; updated pagination label. |
| **Phase 3 – Admin** | Auth, stats, supplier approve/reject, product moderation, orders, delivery lifecycle, RBAC & Login UI | **6 / 6 API + 4 / 4 browser UI checks passed** | Fixed `500 CastError` on invalid supplier ID (`dashboardController.js`) + added global `CastError` → `400` handler (`errorMiddleware.js`); hid Invoice PDF on unpaid closed orders; updated pagination label. |
| **Phase 4 – Payments** | COD checkout/collect, live Razorpay Test Mode order creation, invalid/valid HMAC verify, idempotency, failure/cancel, refund guards, RBAC | **10 / 10 API tests passed** | Added already-paid redirect on `FarmerPaymentFailedPage`; added inline error display inside `AdminPaymentsPage` Refund modal. |
| **Phase 5 – AI Assistant** | Auth/RBAC, input validation, missing/invalid key handling, rate-limit headers, zero secret leak | **4 passed, 4 partial (OpenAI `429`), 0 failed** | Fixed wrong `Delivery` (`partnerName`) and `Invoice` (`invoiceDate`) field names in `aiService.js`. |
| **Phase 6 – Security & Quality** | JWT expiry/tamper, NoSQL injection, reset non-enumeration, path traversal, headers/CORS, bcrypt, DB audit, XSS scan, public UI checks | **8 / 8 security/DB + 5 / 5 browser UI checks passed** | Added `x-powered-by` disable & baseline security headers (`server.js`); stopped creating empty orphan `AIConversation` docs when AI fails (`aiController.js`). |
| **Phase 6.1 – Risk Audit** | `npm audit`, DB orphan inspection, hardcoded secret scan | **Completed (read-only)** | Confirmed `0` hardcoded secrets in tracked source files; documented dependency advisories and pre-existing Dec 7–8 orphan records. |

### Build & Dependency Audit Status

- **Frontend build (`npm --prefix frontend run build`):** Passed cleanly (`0` errors; minor Vite chunk-size warning for bundle > 500 kB).
- **Frontend `npm audit --omit=dev`:** `0` vulnerabilities.
- **Backend `npm audit --omit=dev`:** `2` critical findings (`mongoose@8.24.12` → `mongodb@6.20.0`). See Known Limitations below.

---

## Known Limitations & Open Risks

1. **OpenAI API Quota (`429 AI_QUOTA_EXCEEDED`):** Live English, Telugu, Roman Telugu, and LLM prompt-injection responses could not be evaluated until the configured `OPENAI_API_KEY` has active credits/quota.
2. **Razorpay Webhook Secret Not Set:** Signed webhook delivery (`payment.captured`, `payment.failed`, `refund.processed`) is implemented but awaiting `RAZORPAY_WEBHOOK_SECRET` in `backend/.env`.
3. **Razorpay Full/Partial Refunds:** Validation, RBAC, and lock-release passed; an actual gateway refund call still requires completing a captured Test Mode payment in the Razorpay Checkout popup UI.
4. **Backend Dependency Advisories (`mongoose@8.24.12` / `mongodb@6.20.0`):**
   - `GHSA-qmhq-mh7j-xr7c` (Critical – SRV validation)
   - `GHSA-77w5-j825-v4qm` (High – timeout reply exposure; low practical impact without `timeoutMS`)
   - `GHSA-c5cf-gf4q-92vj` (Moderate – OIDC auth; not used by SeedLink)
   - No `mongoose@8.x` patch resolves all three; full remediation requires a breaking upgrade to `mongoose@9.13.6` (recommended post-demo on a separate branch).
5. **Pre-existing Orphaned MongoDB Records:** Read-only audit identified 15 leftover documents from earlier Dec 7–8 test runs whose parent users/orders no longer exist (`5 deliveries`, `5 invoices`, `4 payments`, `1 empty aiconversation`). They were left untouched pending manual approval to clean up.
6. **Credential Rotation:** Rotate Razorpay Test Mode credentials directly in `backend/.env` before final submission or deployment.

---

## Screenshots

All **15 genuine screenshots** captured from the live SeedLink application (`0` console errors) are stored under `docs/screenshots/`. See [docs/SCREENSHOTS_CHECKLIST.md](docs/SCREENSHOTS_CHECKLIST.md) for details.

| # | Screen | Preview |
| :--- | :--- | :--- |
| 1 | Home Page | ![Home Page](docs/screenshots/01-home-page.png) |
| 2 | Login & Registration (`/login/farmer`) | ![Login](docs/screenshots/02-login-registration.png) |
| 3 | Farmer Dashboard (Telugu + English) | ![Farmer Dashboard](docs/screenshots/03-farmer-dashboard.png) |
| 4 | Farmer Product Marketplace | ![Marketplace](docs/screenshots/04-farmer-marketplace.png) |
| 5 | Product Details | ![Product Details](docs/screenshots/05-product-details.png) |
| 6 | Product Comparison | ![Product Comparison](docs/screenshots/06-product-comparison.png) |
| 7 | Shopping Cart | ![Shopping Cart](docs/screenshots/07-shopping-cart.png) |
| 8 | Checkout | ![Checkout](docs/screenshots/08-checkout.png) |
| 9 | Order Tracking | ![Order Tracking](docs/screenshots/09-order-tracking.png) |
| 10 | Payment History | ![Payment History](docs/screenshots/10-payment-history.png) |
| 11 | Supplier Dashboard | ![Supplier Dashboard](docs/screenshots/11-supplier-dashboard.png) |
| 12 | Supplier Product Management | ![Supplier Products](docs/screenshots/12-supplier-products.png) |
| 13 | Supplier Orders | ![Supplier Orders](docs/screenshots/13-supplier-orders.png) |
| 14 | Admin Dashboard | ![Admin Dashboard](docs/screenshots/14-admin-dashboard.png) |
| 15 | Admin Supplier Verification | ![Admin Verification](docs/screenshots/15-admin-supplier-verification.png) |

---

## Team Members & Project Guide

> *The names, institution, department, guide name, and academic year below were provided for documentation and should be confirmed against official university records. Replace `<placeholder>` items before final submission.*

| # | Name | Roll Number / ID | Department / Institution |
| :--- | :--- | :--- | :--- |
| 1 | MALKANNA PALLAVI | `<Roll Number — pending confirmation>` | CSE, Chaitanya (Deemed to be University) |
| 2 | CHELKALA ANSIKA REDDY | `<Roll Number — pending confirmation>` | CSE, Chaitanya (Deemed to be University) |
| 3 | SAILI LAKSHMI KALYANI | `<Roll Number — pending confirmation>` | CSE, Chaitanya (Deemed to be University) |
| 4 | GANDU HARISHIN KUMAR | `<Roll Number — pending confirmation>` | CSE, Chaitanya (Deemed to be University) |
| 5 | SANA GUNA CHAITANYA | `<Roll Number — pending confirmation>` | CSE, Chaitanya (Deemed to be University) |

- **Project Guide:** Dr. E. Aravind, `<Designation / Qualifications — pending confirmation>`, Department of Computer Science and Engineering (CSE), Chaitanya (Deemed to be University)
- **Academic Year:** 2026–2027 *(pending official confirmation)*

---

## Project Documentation

| Document | Purpose |
| :--- | :--- |
| [docs/PROJECT_ABSTRACT.md](docs/PROJECT_ABSTRACT.md) | Concise academic abstract & missing confirmation list |
| [docs/PROBLEM_STATEMENT_AND_OBJECTIVES.md](docs/PROBLEM_STATEMENT_AND_OBJECTIVES.md) | Existing system, problem statement, objectives, scope & limitations |
| [docs/MODULE_DOCUMENTATION.md](docs/MODULE_DOCUMENTATION.md) | Detailed breakdown of all 12 implemented SeedLink modules |
| [docs/TECHNOLOGY_STACK.md](docs/TECHNOLOGY_STACK.md) | Verified package versions, architecture & communication flow |
| [docs/FUTURE_ENHANCEMENTS.md](docs/FUTURE_ENHANCEMENTS.md) | Realistic future improvements (clearly separated from implemented features) |
| [docs/ARCHITECTURE_AND_UML.md](docs/ARCHITECTURE_AND_UML.md) | Architecture, Use Case, Class, Sequence & Activity diagrams (`docs/diagrams/`) |
| [docs/DATABASE_DOCUMENTATION.md](docs/DATABASE_DOCUMENTATION.md) | MongoDB schema reference for all 10 Mongoose models & ER diagram |
| [docs/DFD_DOCUMENTATION.md](docs/DFD_DOCUMENTATION.md) | Level 0, Level 1, and Level 2 Data Flow Diagrams |
| [docs/TESTING_DOCUMENTATION.md](docs/TESTING_DOCUMENTATION.md) | Verified test cases across Phases 1–10 |
| [docs/BUG_FIX_REPORT.md](docs/BUG_FIX_REPORT.md) | Root-cause analysis & retest log for 12 fixed bugs |
| [docs/SCREENSHOTS_CHECKLIST.md](docs/SCREENSHOTS_CHECKLIST.md) | Inventory of all 15 captured PNG screenshots |
| [docs/PROJECT_DEMO_GUIDE.md](docs/PROJECT_DEMO_GUIDE.md) | Step-by-step final-year viva & demonstration script |
| [docs/FINAL_QA_REPORT.md](docs/FINAL_QA_REPORT.md) | Final QA report, advisories & database audit summary |
| [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md) | Release checklist, DB cleanup plan & Mongoose 9 upgrade guide |

---

## License

This project is developed as a final-year academic project (`ISC` license listed in `backend/package.json`).
