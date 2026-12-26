# SeedLink – Bug Fix Report

This report documents every confirmed bug discovered and fixed during **Phases 1–6** testing, along with root causes, modified files, and retest results. All fixes are preserved in the working tree on branch `feature/ai-assistant` (uncommitted). No application source files were modified during Phase 8 documentation.

---

## 1. Summary of Fixed Bugs

| Bug ID | Phase | Severity | Component / File | Status |
|---|---|---|---|---|
| `BUG-01` | Phase 1 | Medium | `backend/controllers/productController.js`, `frontend/src/components/PriceComparison.jsx` | Fixed & Retested |
| `BUG-02` | Phase 1 | High | `backend/controllers/invoiceController.js` | Fixed & Retested |
| `BUG-03` | Phase 1–3 | Medium | `FarmerOrdersPage.jsx`, `FarmerOrderDetailPage.jsx`, `SupplierOrdersPage.jsx`, `SupplierOrderDetailPage.jsx`, `AdminOrdersPage.jsx` | Fixed & Retested |
| `BUG-04` | Phase 1–3 | Low | `frontend/src/components/Pagination.jsx`, `FarmerProductsPage.jsx`, `SupplierProductsPage.jsx`, `AdminProductsPage.jsx` | Fixed & Retested |
| `BUG-05` | Phase 2 | High | `backend/middleware/uploadMiddleware.js` | Fixed & Retested |
| `BUG-06` | Phase 2 | Low | `frontend/src/pages/SupplierEditProductPage.jsx` | Fixed & Retested |
| `BUG-07` | Phase 3 | Medium | `backend/controllers/dashboardController.js`, `backend/middleware/errorMiddleware.js` | Fixed & Retested |
| `BUG-08` | Phase 4 | Medium | `frontend/src/pages/FarmerPaymentFailedPage.jsx` | Fixed & Retested |
| `BUG-09` | Phase 4 | Medium | `frontend/src/pages/AdminPaymentsPage.jsx` | Fixed & Retested |
| `BUG-10` | Phase 5 | Medium | `backend/services/aiService.js` | Fixed & Verified |
| `BUG-11` | Phase 6 | Medium | `backend/controllers/aiController.js` | Fixed & Retested |
| `BUG-12` | Phase 6 | Medium | `backend/server.js` | Fixed & Retested |

---

## 2. Detailed Bug Entries

### `BUG-01` – Missing Discount / Effective Price in Product Comparison
- **Phase:** Phase 1 (Farmer)
- **Root Cause:** `compareProducts` in `backend/controllers/productController.js` omitted `discountPrice` and `effectivePrice`, so `PriceComparison.jsx` compared only regular `price` values instead of actual discounted unit costs.
- **Fix:** Updated `compareProducts` to return both `discountPrice` and `effectivePrice`; updated `PriceComparison.jsx` to display effective price with strikethrough regular price.
- **Retest Result:** Passed (`17/17` Phase 1 API tests passed; `vite build` clean).

### `BUG-02` – Invoices Accessible for Unpaid Cancelled / Rejected Orders
- **Phase:** Phase 1 (Farmer)
- **Root Cause:** `getInvoiceByOrderId` and `downloadInvoicePdf` in `backend/controllers/invoiceController.js` did not block direct requests for unpaid orders whose status was `cancelled` or `rejected`.
- **Fix:** Added server-side guard rejecting unpaid `cancelled`/`rejected` orders with `400 Bad Request`.
- **Retest Result:** Passed (`17/17` Phase 1 tests passed).

### `BUG-03` – Misleading "Pay Now" / "Invoice PDF" Buttons on Closed or Refunded Orders
- **Phase:** Phases 1–3 (Farmer, Supplier, Admin UI)
- **Root Cause:** Order list/detail views displayed `Pay Now` for `refunded`/`partially_refunded` orders and `Invoice PDF` links for unpaid cancelled/rejected orders.
- **Fix:**
  - `FarmerOrdersPage.jsx` & `FarmerOrderDetailPage.jsx`: Hid `Pay Now` for `refunded`/`partially_refunded`; hid `Invoice PDF` for unpaid cancelled/rejected orders.
  - `SupplierOrdersPage.jsx` & `SupplierOrderDetailPage.jsx`: Hid `Invoice PDF` link for unpaid cancelled/rejected orders.
  - `AdminOrdersPage.jsx`: Hid `Invoice PDF` link for unpaid cancelled/rejected orders.
- **Retest Result:** Frontend production build succeeded cleanly (`0` errors).

### `BUG-04` – Hardcoded Pagination Item Label
- **Phase:** Phases 1–3 (UI Consistency)
- **Root Cause:** `frontend/src/components/Pagination.jsx` lacked a configurable label for different list types.
- **Fix:** Added `itemLabel = 'items'` default prop in `Pagination.jsx` and passed `itemLabel="products"` in `FarmerProductsPage.jsx`, `SupplierProductsPage.jsx`, and `AdminProductsPage.jsx`.
- **Retest Result:** Frontend build succeeded cleanly.

### `BUG-05` – License Upload Filter Checked MIME Type Only
- **Phase:** Phase 2 (Supplier Security)
- **Root Cause:** `licenseFilter` in `backend/middleware/uploadMiddleware.js` validated only the client-supplied `mimetype`, allowing spoofed file extensions.
- **Fix:** Added `ALLOWED_LICENSE_EXTENSIONS` validation (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.webp`) alongside MIME type checks.
- **Retest Result:** Passed spoofed-extension rejection retest (`14/14` Phase 2 API tests passed).

### `BUG-06` – Missing Approval Warning Banner on Edit Product Page
- **Phase:** Phase 2 (Supplier UI)
- **Root Cause:** `SupplierEditProductPage.jsx` did not show the `isApproved` warning banner already present on `SupplierAddProductPage.jsx`.
- **Fix:** Added matching `isApproved` warning banner to `SupplierEditProductPage.jsx`.
- **Retest Result:** Frontend build succeeded cleanly.

### `BUG-07` – Invalid Supplier `ObjectId` Returned `500 CastError`
- **Phase:** Phase 3 (Admin API)
- **Root Cause:** `updateSupplierApprovalStatus` in `backend/controllers/dashboardController.js` passed `:id` directly to Mongoose without checking `ObjectId.isValid`, and `errorMiddleware.js` did not map `CastError` to `400`.
- **Fix:** Added `mongoose.Types.ObjectId.isValid(id)` → `400` in `dashboardController.js` and added a global `err.name === 'CastError'` → `400` handler in `backend/middleware/errorMiddleware.js`.
- **Retest Result:** Passed (`6/6` Phase 3 API tests passed).

### `BUG-08` – Already-Paid Order Could Stay on Payment Failed Screen
- **Phase:** Phase 4 (Payments UI)
- **Root Cause:** Navigating to `/farmer/payment/failed` for an already `paid`, `refunded`, or `partially_refunded` checkout group stayed on the failure view.
- **Fix:** Added auto-redirect to `/farmer/payment/success` in `frontend/src/pages/FarmerPaymentFailedPage.jsx` when payment status is already `paid`/`refunded`/`partially_refunded`.
- **Retest Result:** Frontend build succeeded cleanly.

### `BUG-09` – Refund Modal Errors Hidden Behind Overlay
- **Phase:** Phase 4 (Admin Payments UI)
- **Root Cause:** In `frontend/src/pages/AdminPaymentsPage.jsx`, page-level `<Notification>` rendered behind the `z-50` Refund modal backdrop, hiding validation/gateway failure messages from the admin.
- **Fix:** Added inline `refundError` display directly inside the Refund modal.
- **Retest Result:** Frontend build succeeded cleanly.

### `BUG-10` – Wrong Mongoose Field Names in AI Tool Queries
- **Phase:** Phase 5 (AI Service)
- **Root Cause:** `backend/services/aiService.js` queried `Delivery.courierName` (actual field: `partnerName`) and `Invoice.issuedAt` (actual field: `invoiceDate`).
- **Fix:** Updated `aiService.js` to use `partnerName` and `invoiceDate`.
- **Retest Result:** Passed `node --check` and verified directly against `Delivery.js` and `Invoice.js`.

### `BUG-11` – Empty Orphan `AIConversation` Created on API Failure & Unbounded `conversationId`
- **Phase:** Phase 6 (AI / DB Hygiene)
- **Root Cause:** `backend/controllers/aiController.js` instantiated and saved a new `AIConversation` before `generateSeedLinkAIReply(...)` succeeded, leaving empty orphan documents whenever OpenAI failed (`429`/`503`). It also did not cap `conversationId` length before hitting Mongoose validation.
- **Fix:** Moved `new AIConversation(...)` creation to occur **only after** `generateSeedLinkAIReply(...)` succeeds; added explicit `conversationId.length > 100` → `400` check.
- **Retest Result:** Passed live test (`orphanConversations: 0` when OpenAI returned `503`).

### `BUG-12` – Missing Baseline HTTP Security Headers & Exposed `X-Powered-By`
- **Phase:** Phase 6 (Security)
- **Root Cause:** Express exposed `X-Powered-By: Express` and lacked baseline clickjacking/MIME-sniffing/referrer headers.
- **Fix:** Disabled `x-powered-by` and added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` in `backend/server.js`.
- **Retest Result:** Verified present in both API and browser responses.

---

## 3. Configuration Fix (Pre-Phase 1)

- Removed accidentally exposed Razorpay test credentials from `backend/.env.example` and replaced them with empty placeholders. Verified `backend/.env` is ignored by `.gitignore`.

---

## 4. Unresolved Risks, External Blockers & Missing Features

These items were **not** fixed in source code during Phases 1–6.1 because they are external blockers, breaking upgrades, maintenance decisions, or unimplemented enhancements:

1. **OpenAI `429 AI_QUOTA_EXCEEDED`** (external billing/quota limit).
2. **`RAZORPAY_WEBHOOK_SECRET` empty** in `backend/.env` (required for live signed webhooks).
3. **`mongoose@8.24.12` / `mongodb@6.20.0` advisories** (`GHSA-qmhq-mh7j-xr7c` Critical, `GHSA-77w5-j825-v4qm` High, `GHSA-c5cf-gf4q-92vj` Moderate) — requires breaking upgrade to `mongoose@9.13.6` (recommended post-demo on a separate branch).
4. **15 pre-existing orphaned MongoDB documents** from Dec 7–8, 2026 (left untouched awaiting backup and explicit cleanup approval).
5. **Unimplemented Features:** Farmer profile editing, admin license document view/download, admin product deletion, admin user directory, fake-product reporting, and Supplier/Admin AI Assistant.
