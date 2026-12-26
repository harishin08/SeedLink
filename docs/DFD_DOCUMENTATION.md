# SeedLink – Data Flow Diagrams (DFD) Documentation

This document explains the Level 0, Level 1, and Level 2 Data Flow Diagrams (DFDs) for **SeedLink – Verified Seeds and Fertilizer Platform**, derived directly from the implemented backend routes, controllers, services, and Mongoose models.

---

## 1. DFD Level 0 – Context Diagram

- **Diagram File:** [dfd-level-0.mmd](diagrams/dfd-level-0.mmd)
- **System Boundary:** `0.0 SeedLink Verified Seeds & Fertilizer Platform`

### External Entities & Data Flows

| External Entity | Data Sent to SeedLink | Data Received from SeedLink |
|---|---|---|
| **Farmer** | Registration details, login credentials, search/filter queries, product comparison IDs, cart updates, checkout details, AI prompts (English/Telugu/Roman Telugu), delivery receipt confirmation | Verified product catalog, normalized comparison results, orders, delivery tracking timelines, PDF invoices, payment results, bilingual AI responses |
| **Supplier** | Registration + license document (PDF/image), login credentials, profile updates, products + images, stock edits, order accept/reject/process actions, shipment prep details | Approval status, supplier-specific orders, delivery prep info, PDF invoices |
| **Admin** | Admin login credentials, supplier/product approval decisions, COD collection confirmations, full/partial refund requests, delivery partner assignment & status updates | Dashboard statistics, pending supplier/product queues, platform orders, payment records, delivery tracking |
| **Razorpay Test Gateway** | Checkout verification callback payload, signed webhook events | Gateway order creation requests, refund requests |
| **OpenAI API** | System/user prompts plus farmer-scoped read-only MongoDB tool results | Bilingual farming and marketplace response text |
| **SMTP Server (Optional)** | — (outbound notification target) | Password reset link emails (via Nodemailer when configured) |

---

## 2. DFD Level 1 – Main System Processes

- **Diagram File:** [dfd-level-1.mmd](diagrams/dfd-level-1.mmd)

### Processes

| Process ID | Process Name | Responsibilities | Data Stores Accessed |
|---|---|---|---|
| **1.0** | Auth & RBAC | Registration, role-portal login, bcrypt verification, JWT `HttpOnly` cookie issuance, logout, password reset tokens, role guards | `D1: Users` |
| **2.0** | Supplier Verification | Supplier license document upload (private storage), pending queue retrieval, admin approve/reject workflow with notes | `D1: Users` |
| **3.0** | Product Management & Moderation | Approved supplier product CRUD, product image upload (public `/uploads/products/`), stock updates, re-approval on major edits, admin approve/reject | `D2: Products` |
| **4.0** | Marketplace, Search & Compare | Public/farmer browsing of approved & published products, keyword/category/brand/price filtering, pagination, normalized unit-price comparison | `D2: Products` |
| **5.0** | Cart & Checkout | Live stock-checked cart operations and transactional multi-supplier checkout (stock decrement, order split, payment & delivery initialization) | `D2: Products`, `D3: Carts`, `D4: Orders & CheckoutSubmissions`, `D5: Deliveries`, `D6: Payments & WebhookEvents` |
| **6.0** | Orders & Delivery | Supplier order lifecycle (`pending` → `accepted` → `processing` → `completed` / `rejected`), farmer cancellation, shipment prep, admin delivery assignment/status updates, farmer receipt confirmation | `D4: Orders & CheckoutSubmissions`, `D5: Deliveries` |
| **7.0** | Payments, Refunds & Invoices | Razorpay Test Mode order creation, HMAC signature verification, failure logging, idempotent webhook processing, admin COD collection & full/partial refunds, PDFKit invoice generation | `D4: Orders & CheckoutSubmissions`, `D6: Payments & WebhookEvents`, `D7: Invoices`, plus `Razorpay Test API` |
| **8.0** | SeedLink AI Assistant | Farmer-only bilingual chat (`en`, `te`, `roman-te`, `auto`) with scoped read-only tool queries for catalog, orders, deliveries, and invoices, persisted after successful reply | `D2: Products`, `D4: Orders & CheckoutSubmissions`, `D5: Deliveries`, `D7: Invoices`, `D8: AIConversations`, plus `OpenAI API` |

### Data Stores

| Store ID | Name | Underlying MongoDB Collection(s) |
|---|---|---|
| `D1` | Users | `users` |
| `D2` | Products | `products` |
| `D3` | Carts | `carts` |
| `D4` | Orders & CheckoutSubmissions | `orders`, `checkoutsubmissions` |
| `D5` | Deliveries | `deliveries` |
| `D6` | Payments & WebhookEvents | `payments`, `webhookevents` |
| `D7` | Invoices | `invoices` |
| `D8` | AIConversations | `aiconversations` |

---

## 3. DFD Level 2 – Detailed Cart, Checkout & Payment Flow

- **Diagram File:** [dfd-level-2.mmd](diagrams/dfd-level-2.mmd)
- **Expanded Process:** `5.0 Detailed Cart, Checkout & Payment Flow` (integrating checkout transaction and Razorpay payment lifecycle)

### Sub-Processes

| Sub-Process | Name | Data Movement & Control Rule |
|---|---|---|
| **5.1** | Validate Cart & Stock | Reads `Carts` and live `Products`; ensures cart is non-empty and items are approved, published, and in stock. |
| **5.2** | Check Idempotency Key | Checks/inserts `(farmer, idempotencyKey)` in `CheckoutSubmissions`. Duplicate keys replay the existing checkout result instead of creating duplicate orders. |
| **5.3** | Atomic Stock Decrement | Conditionally decrements `Products.stockQuantity` only when sufficient stock remains; aborts and rolls back transaction otherwise. |
| **5.4** | Split Orders by Supplier | Groups cart items by `supplier` and creates one `Order` document per supplier under a shared `checkoutGroupId`. |
| **5.5** | Create Payment & Delivery Records | Creates one unified `Payment` covering all split orders, creates one `Delivery` per order, updates `CheckoutSubmissions.orderNumbers`, and clears `Carts.items`. |
| **5.6** | Create Razorpay Gateway Order | Computes trusted `amountInPaise` server-side, creates a Razorpay Test Mode order via SDK, saves `razorpayOrderId` in `Payments`, and returns only the public `keyId` to the frontend. |
| **5.7** | Verify HMAC Signature / Webhook | Verifies `razorpay_order_id\|razorpay_payment_id` HMAC-SHA256 signature on client callback or raw-body webhook signature, recording `eventId` in `WebhookEvents` for idempotency. |
| **5.8** | Sync Orders & Invoices Paid | Marks `Payment`, linked `Orders`, and existing `Invoices` as `paid` (rejecting unpaid cancelled/rejected orders from invoice export). |
| **5.9** | Initiate Refund & Lock Control | Admin triggers full or partial refund; `refundLockAt` prevents concurrent duplicate requests while Razorpay processes the refund, then updates `refundedAmount`, `refunds[]`, `Order`, and `Invoice`. |

---

## 4. Security & Trust Boundaries

1. **Client-to-Backend Boundary:** All API traffic passes through CORS, security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), rate limiting on auth/AI routes, and JWT cookie authentication (`protect` + `authorizeRoles`).
2. **Webhook Raw-Body Boundary:** `POST /api/payments/webhook` is mounted **before** `express.json()` in `backend/server.js` so HMAC verification runs against the exact raw bytes signed by Razorpay.
3. **Private vs. Public Uploads:** Supplier license documents are stored outside public static serving (`backend/uploads/licenses/`); only product images are served under `/uploads/products/`.
4. **AI Data-Scoping Boundary:** The AI assistant's backend tools enforce the authenticated farmer's `userId` so one farmer can never query another farmer's orders, deliveries, or invoices, and OpenAI credentials remain strictly server-side.
