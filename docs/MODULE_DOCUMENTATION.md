# SeedLink – Complete Module Documentation

This document describes the implemented modules of **SeedLink – Verified Seeds and Fertilizer Platform** on branch `feature/ai-assistant` (latest commit `1d1da41`), mapped directly to backend routes, controllers, models, and frontend pages.

> **Scope Note:** Modules 1–6 cover the core requested modules, followed by Modules 7–12 covering the remaining implemented SeedLink modules so the documentation reflects the complete codebase. Unimplemented features are noted explicitly rather than invented.

---

## 1. Authentication and Authorization

- **Purpose:** Secures separate registration/login portals for Farmers, Suppliers, and Admins while enforcing role-based access control (RBAC) and session protection.
- **Backend Components:** `backend/routes/authRoutes.js`, `backend/controllers/authController.js`, `backend/middleware/authMiddleware.js` (`protect`), `backend/middleware/roleMiddleware.js` (`authorizeRoles`, `requireApprovedSupplier`), `backend/models/User.js`.
- **Frontend Pages:** `FarmerRegisterPage.jsx`, `FarmerLoginPage.jsx`, `SupplierRegisterPage.jsx`, `SupplierLoginPage.jsx`, `AdminLoginPage.jsx`, `ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `ProtectedRoute.jsx`, `AuthContext.jsx`.
- **Key Features:**
  - Role-specific login (`POST /api/auth/{role}/login`) supporting email or mobile number (no public Admin registration).
  - Password hashing via `bcrypt` (12 salt rounds); `password`, `resetPasswordToken`, and `resetPasswordExpires` marked `select: false` and stripped in `toJSON`.
  - JWT stored in `HttpOnly`, `SameSite=Lax` cookie (`seedlink_token`) with Bearer fallback.
  - Auth rate limiter (`20` req / `15` min per IP) and non-enumerating forgot-password flow with SHA-256 hashed 15-minute expiring reset token (optional SMTP via Nodemailer).
  - HTTP security headers (`x-powered-by` disabled, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`).

---

## 2. Farmer Module

- **Purpose:** Provides a bilingual (Telugu & English) self-service portal for farmers to discover verified inputs, manage purchases, track deliveries, download invoices, and access AI help.
- **Frontend Pages:** `FarmerDashboardPage.jsx`, `FarmerProfilePage.jsx`, `FarmerHelpPage.jsx`, `FarmerLayout.jsx`, `FarmerNavbar.jsx`, `FarmerSidebar.jsx`, `TeluguVoiceButton.jsx`.
- **Key Features:**
  - Visual agricultural dashboard with photo-driven cards and Telugu voice guidance (`Web Speech API`).
  - Profile viewing (`/farmer/profile`).
  - Help & support page (`/farmer/help`).
- **Known Limitation:** Farmer profile **editing** (`PATCH /api/auth/me`) is **not currently implemented** (profile view is read-only).

---

## 3. Supplier Module

- **Purpose:** Enables verified agricultural suppliers to onboard with business documentation, manage approved seed/fertilizer listings, maintain stock, fulfil orders, and prepare shipments.
- **Backend Components:** `backend/routes/supplierRoutes.js`, `backend/controllers/supplierController.js`, `backend/controllers/supplierOrderController.js`, `backend/middleware/uploadMiddleware.js`.
- **Frontend Pages:** `SupplierDashboardPage.jsx`, `SupplierProfilePage.jsx`, `SupplierProductsPage.jsx`, `SupplierAddProductPage.jsx`, `SupplierEditProductPage.jsx`, `SupplierProductDetailPage.jsx`, `SupplierOrdersPage.jsx`, `SupplierOrderDetailPage.jsx`, `SupplierDeliveryPage.jsx`, `SupplierShipmentUpdatePage.jsx`.
- **Key Features:**
  - Mandatory license document upload on registration (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.webp`; max 5 MB; stored privately in `backend/uploads/licenses/`).
  - New accounts enter as `approvalStatus: 'pending'`; `requireApprovedSupplier` blocks product CRUD with `403` until Admin approval.
  - Product CRUD with up to 5 product images (max 3 MB each under `/uploads/products/`), stock quantity updates, and automatic reset to `pending` re-approval on material edits.
  - Supplier order status transitions (`pending` → `accepted` / `rejected` with atomic stock restore → `processing` → `completed`).
  - Shipment preparation details (`readyForPickup`, package count, weight note, dispatch notes).
  - Approval warning banner on both Add and Edit product pages.

---

## 4. Admin Module

- **Purpose:** Central oversight control center for approving suppliers, moderating products, monitoring orders, collecting COD payments, issuing Razorpay refunds, and managing deliveries.
- **Backend Components:** `backend/routes/adminRoutes.js`, `backend/routes/authRoutes.js` (admin stats & supplier status), `backend/controllers/dashboardController.js`, `backend/controllers/adminController.js`.
- **Frontend Pages:** `AdminDashboardPage.jsx`, `AdminProductsPage.jsx`, `AdminOrdersPage.jsx`, `AdminPaymentsPage.jsx`, `AdminDeliveriesPage.jsx`.
- **Key Features:**
  - Live MongoDB statistics (users by role, pending supplier count, catalog verification counts).
  - Pending supplier approval queue with `Approve` / `Reject` actions and notes (`ObjectId` validated → `400` on invalid IDs).
  - Product moderation queue (`pending`, `approved`, `rejected`, `all`) recording `approvalInfo` and `auditTrail` entries.
  - Read-only platform order monitoring with search and date-range filters.
  - Payment management (exact-amount COD collection & full/partial Razorpay refund modal with inline error feedback).
  - Delivery partner assignment, auto-generated `SLTRK-*` tracking numbers, ETA updates, validated delivery transitions, failed attempts, and confirmation.
- **Known Unimplemented Features:** Admin license document view/download, admin product delete endpoint, admin user management directory, and fake-product reporting workflow (`404` if probed).

---

## 5. Product Marketplace

- **Purpose:** Delivers the verified catalog of seeds and fertilizers visible exclusively to Farmers (approved & published items only) and Admins (all items for moderation).
- **Backend Components:** `backend/routes/productRoutes.js`, `backend/controllers/productController.js`, `backend/models/Product.js`.
- **Frontend Pages:** `FarmerProductsPage.jsx`, `FarmerProductDetailPage.jsx`, `Pagination.jsx`.
- **Key Features:**
  - Strictly scoped visibility filter (`verificationStatus: 'approved'` and `isPublished: true` for farmers).
  - Two primary categories (`Seeds`, `Fertilizers`) with 12 validated sub-categories and 6 allowed units (`kg`, `g`, `L`, `mL`, `packet`, `bag`).
  - Featured seeds, fertilizers, verified items, and recent arrivals (`GET /api/products/featured`).
  - Detailed product view showing discounted price with strikethrough original price, unit rate, certification number/authority, approval date, stock availability, specifications, usage instructions, and reviews.
  - Configurable pagination (`itemLabel="products"`).

---

## 6. Product Search and Comparison

- **Purpose:** Helps farmers locate relevant verified inputs quickly and compare equivalent products fairly across different package sizes and discounts.
- **Backend Components:** `backend/routes/productRoutes.js` (`GET /api/products/search`, `GET /api/products/compare`), `backend/controllers/productController.js`.
- **Frontend Pages:** `FarmerProductsPage.jsx`, `FarmerComparePage.jsx`, `PriceComparison.jsx`.
- **Key Features:**
  - Keyword search with optional autocomplete (`suggestionsOnly=true`) backed by a compound text index on `{ name, brand, manufacturer, subCategory }`.
  - Filtering by category, sub-category, brand, min/max price, in-stock status, and sorting.
  - Comparison API accepts `productId`, `subCategory`, or `q` query parameters and returns `price`, `discountPrice`, `effectivePrice`, and normalized unit price (e.g., per `kg` or `L`).
  - Frontend `/farmer/compare?productId=<id>` highlights the **Lowest Comparable Price** badge and shows strikethrough regular pricing on discounted items.

---

## 7. Cart and Atomic Multi-Supplier Checkout *(Additional Implemented Module)*

- **Backend Components:** `backend/routes/cartRoutes.js`, `backend/controllers/cartController.js`, `backend/models/Cart.js`, `backend/models/CheckoutSubmission.js`, `backend/controllers/orderController.js`.
- **Frontend Pages:** `FarmerCartPage.jsx`, `FarmerCheckoutPage.jsx`, `CartContext.jsx`.
- **Key Features:** One persistent cart per farmer, safe whole-number quantities, live stock validation, and transactional checkout (`POST /api/orders/checkout`) with idempotency key protection, conditional stock decrement, automatic supplier-wise order splitting under a shared `checkoutGroupId`, unified `Payment` creation, isolated `Delivery` creation per order, and cart clearing.

---

## 8. Order Management *(Additional Implemented Module)*

- **Backend Components:** `backend/routes/orderRoutes.js`, `backend/controllers/orderController.js`, `backend/controllers/supplierOrderController.js`, `backend/models/Order.js`.
- **Frontend Pages:** `FarmerOrdersPage.jsx`, `FarmerOrderDetailPage.jsx`, `SupplierOrdersPage.jsx`, `SupplierOrderDetailPage.jsx`, `AdminOrdersPage.jsx`.
- **Key Features:** Immutable farmer/supplier/item snapshots, `SUPPLIER_ORDER_TRANSITIONS` state machine, farmer pending-order cancellation with atomic stock restore, `statusHistory` audit log, and guarded `Pay Now` / `Invoice PDF` buttons (hidden for refunded or unpaid closed orders).

---

## 9. Payment, Refund and Webhook Module *(Additional Implemented Module)*

- **Backend Components:** `backend/routes/paymentRoutes.js`, `backend/controllers/paymentController.js`, `backend/utils/razorpayUtils.js`, `backend/models/Payment.js`, `backend/models/WebhookEvent.js`, plus raw-body route mount in `backend/server.js`.
- **Frontend Pages:** `FarmerPaymentPage.jsx`, `FarmerPaymentsPage.jsx`, `FarmerPaymentSuccessPage.jsx`, `FarmerPaymentFailedPage.jsx`, `AdminPaymentsPage.jsx`.
- **Key Features:** Razorpay **Test Mode** order creation (trusted server-side `amountInPaise`), HMAC-SHA256 `timingSafeEqual` verification, duplicate verification idempotency, failure recording with retry/COD switch, already-paid redirect on failed screen, raw-body idempotent webhook handler (`WebhookEvent`), exact-amount Admin COD collection, and full/partial Admin refunds guarded by `REFUND_LOCK_TTL_MS` (`2 min`).
- **Pending External Items:** `RAZORPAY_WEBHOOK_SECRET` not yet set; live captured Test Mode refund popup test pending.

---

## 10. Delivery Tracking and Fulfilment *(Additional Implemented Module)*

- **Backend Components:** `backend/routes/deliveryRoutes.js`, `backend/controllers/deliveryController.js`, `backend/models/Delivery.js`.
- **Frontend Pages:** `FarmerDeliveryTrackingPage.jsx`, `SupplierDeliveryPage.jsx`, `SupplierShipmentUpdatePage.jsx`, `AdminDeliveriesPage.jsx`.
- **Key Features:** 1:1 `Delivery` per `Order`, partner assignment (`partnerName`, `assignedPerson`, `partnerContact`), auto-generated `SLTRK-*` tracking numbers, validated `ADMIN_DELIVERY_TRANSITIONS`, delivery attempt logging, 6-step farmer tracking timeline, and farmer receipt confirmation.

---

## 11. Invoice Generation (PDF) *(Additional Implemented Module)*

- **Backend Components:** `backend/routes/invoiceRoutes.js`, `backend/controllers/invoiceController.js`, `backend/models/Invoice.js` (`pdfkit`).
- **Frontend Pages:** `FarmerInvoicesPage.jsx`, invoice links on order detail pages.
- **Key Features:** Immutable per-order invoice snapshots, JSON preview and on-demand PDF download, role-scoped ownership checks, and server-side block (`400`) preventing invoice generation for unpaid `cancelled` or `rejected` orders.

---

## 12. SeedLink AI Assistant (Farmer-Only) *(Additional Implemented Module)*

- **Backend Components:** `backend/routes/aiRoutes.js`, `backend/controllers/aiController.js`, `backend/services/aiService.js`, `backend/models/AIConversation.js`.
- **Frontend Pages:** `FarmerAIPage.jsx`.
- **Key Features:** Farmer-only RBAC (`403` for Suppliers/Admins), per-user rate limiting, `conversationId` length validation (`<= 100`), read-only MongoDB tool scoping strictly to approved catalog and the logged-in farmer's own records, `auto` / `te` / `en` / `roman-te` language selection, Web Speech API voice controls, and safe persistence (creates `AIConversation` **only after** a successful AI reply, preventing empty orphan docs).
- **External Blocker:** Live OpenAI responses currently return `429 credit_balance_exhausted` until the API key has active credits.
