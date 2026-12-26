# SeedLink – Database Documentation

This document describes the MongoDB Atlas database schema implemented via Mongoose in `backend/models/` on branch `feature/ai-assistant`. No real database URIs, credentials, or personal records are included.

---

## 1. Database Overview

- **Database Engine:** MongoDB Atlas (Document-oriented NoSQL)
- **ODM Library:** Mongoose (`mongoose@^8.9.5` in `backend/package.json`; resolved version `8.24.12`)
- **Total Collections:** 10 Mongoose-managed collections
- **Design Approach:** Normalized `ObjectId` references for live identity, ownership, and relational integrity, paired with embedded historical **snapshots** inside `Order`, `Invoice`, and `AIConversation` so completed financial and audit records remain accurate even if upstream user or product details later change.
- **Transactional Integrity:** Multi-document ACID transactions (MongoDB sessions) are used for critical workflows such as checkout (`POST /api/orders/checkout`), where idempotency records, conditional stock decrements, multi-supplier orders, payment creation, delivery creation, and cart clearing must succeed or fail together.
- **ER Diagram:** [database-er-diagram.mmd](diagrams/database-er-diagram.mmd)

---

## 2. Collections Summary

| # | Model Name | MongoDB Collection | Purpose | Primary References |
|---|---|---|---|---|
| 1 | `User` | `users` | Stores Farmer, Supplier, and Admin accounts, bcrypt password hashes, reset tokens, and supplier verification metadata. | None (root identity entity) |
| 2 | `Product` | `products` | Stores seeds and fertilizer listings, pricing, stock, approval workflow metadata, reviews, and audit trail. | `supplier` → `User`, `approvalInfo.approvedBy` → `User`, `reviews[].user` → `User`, `auditTrail[].actor` → `User` |
| 3 | `Cart` | `carts` | Maintains one active shopping cart per farmer with validated item quantities. | `farmer` → `User`, `items[].product` → `Product` |
| 4 | `CheckoutSubmission` | `checkoutsubmissions` | Enforces atomic checkout idempotency per farmer to prevent duplicate multi-supplier orders. | `farmer` → `User` |
| 5 | `Order` | `orders` | Represents a single supplier's fulfilment order created from a checkout group, including item/party snapshots and status history. | `farmer` → `User`, `supplier` → `User`, `payment` → `Payment`, `items[].product` → `Product` |
| 6 | `Payment` | `payments` | Tracks one unified Razorpay or COD payment per `checkoutGroupId`, refunds, concurrency lock, COD collections, and payment history. | `farmer` → `User`, `orders[]` → `Order`, `refunds[].initiatedBy` → `User` |
| 7 | `Delivery` | `deliveries` | Tracks shipment preparation, courier partner details, attempts, receipt confirmations, and status timeline for each order. | `order` → `Order`, `farmer` → `User`, `supplier` → `User` |
| 8 | `Invoice` | `invoices` | Stores immutable billing records generated per order for viewing and PDF export via PDFKit. | `order` → `Order`, `farmer` → `User`, `supplier` → `User` |
| 9 | `WebhookEvent` | `webhookevents` | Logs processed Razorpay webhook event IDs to guarantee idempotent webhook handling. | None (referenced by `eventId`, `razorpayOrderId`, `razorpayPaymentId`) |
| 10 | `AIConversation` | `aiconversations` | Persists farmer-specific bilingual AI chat sessions and snapshots of recommended products and referenced orders. | `userId` → `User`, `recommendedProducts[].productId` → `Product`, `relatedOrders[].orderId` → `Order` |

---

## 3. Detailed Collection Schemas

All collections enable `{ timestamps: true }`, adding `createdAt` (`Date`) and `updatedAt` (`Date`) automatically.

### 3.1 `User` (`users`)

Source: `backend/models/User.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `role` | `String` | Yes | — | Enum: `farmer`, `supplier`, `admin` |
| `fullName` | `String` | Yes | — | Trimmed, length 2–100 |
| `email` | `String` | Yes | — | Unique, lowercase, trimmed |
| `mobileNumber` | `String` | No | — | Unique, sparse, trimmed |
| `password` | `String` | Yes | — | Min length 8, `select: false`, hashed with bcrypt (12 salt rounds) in `pre('save')` |
| `state` | `String` | No | `''` | Trimmed |
| `district` | `String` | No | `''` | Trimmed |
| `village` | `String` | No | `''` | Trimmed |
| `address` | `String` | No | `''` | Trimmed |
| `supplierDetails` | `Object` | No | `undefined` | Subdocument (`_id: false`): `businessName`, `gstNumber` (uppercase, default `''`), `businessRegistrationDetails`, `licenseDocument` (`originalName`, `filename`, `mimeType`, `size`, `path`, default `null`), `approvalStatus` (`pending \| approved \| rejected`, default `pending`), `approvalNotes` (default `''`) |
| `resetPasswordToken` | `String` | No | — | `select: false` |
| `resetPasswordExpires` | `Date` | No | — | `select: false` |

- **Instance Method:** `comparePassword(candidatePassword)` uses `bcrypt.compare`.
- **Serialization (`toJSON`):** Removes `password`, `resetPasswordToken`, `resetPasswordExpires`, and `__v`.
- **Indexes:** `_id` (PK), `email` (unique), `mobileNumber` (unique, sparse).

---

### 3.2 `Product` (`products`)

Source: `backend/models/Product.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `name` | `String` | Yes | — | Trimmed, max length 150 |
| `comparableGroup` | `String` | No | `''` | Trimmed, lowercase, indexed |
| `description` | `String` | Yes | — | Trimmed, max length 3000 |
| `category` | `String` | Yes | — | Enum: `Seeds`, `Fertilizers`; indexed |
| `subCategory` | `String` | Yes | — | Indexed; enum of 12 values: Seeds (`Rice seeds`, `Wheat seeds`, `Maize seeds`, `Cotton seeds`, `Vegetable seeds`, `Pulses seeds`), Fertilizers (`Organic fertilizers`, `Chemical fertilizers`, `Bio-fertilizers`, `NPK fertilizers`, `Urea`, `Compost`) |
| `brand` | `String` | Yes | — | Trimmed, indexed |
| `manufacturer` | `String` | Yes | — | Trimmed |
| `price` | `Number` | Yes | — | Min `0`, indexed |
| `discountPrice` | `Number` | No | `null` | Min `0`; validated `< price` when provided |
| `packageSize` | `Number` | Yes | — | Min `0.01` |
| `unit` | `String` | Yes | — | Enum: `kg`, `g`, `L`, `mL`, `packet`, `bag` |
| `stockQuantity` | `Number` | Yes | `0` | Min `0` |
| `images` | `[String]` | No | `[]` | Paths under `/uploads/products/` |
| `supplier` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `manufacturingDate` | `Date` | No | `null` | Optional batch date |
| `expiryDate` | `Date` | No | `null` | Optional expiry date |
| `certificationNumber` | `String` | No | `''` | Trimmed, max length 100 |
| `certificationBody` | `String` | No | `''` | Trimmed, max length 150 |
| `usageInstructions` | `String` | No | `''` | Trimmed, max length 2000 |
| `suitableCrops` | `[String]` | No | `[]` | Recommended crop tags |
| `availableLocation` | `String` | No | `''` | Trimmed, max length 200 |
| `verificationStatus` | `String` | No | `'pending'` | Enum: `pending`, `approved`, `rejected`; indexed |
| `approvalInfo` | `Object` | No | `{}` | `approvedBy` (Ref `User`), `approvedAt`, `certificationNumber`, `certificationBody`, `remarks` |
| `isPublished` | `Boolean` | No | `false` | Indexed |
| `isFeatured` | `Boolean` | No | `false` | Indexed |
| `specifications` | `[Object]` | No | `[]` | `{ label, value }` (`_id: false`) |
| `reviews` | `[Object]` | No | `[]` | `{ user (Ref User), reviewerName, rating (1–5), comment (max 1000), createdAt }` (`_id: true`) |
| `auditTrail` | `[Object]` | No | `[]` | `{ action, actor (Ref User), actorRole (supplier\|admin), previousStatus, newStatus, note, timestamp }`; action enum: `submitted`, `updated_minor`, `stock_updated`, `edited_reapproval_required`, `approved`, `rejected` |

- **Validation Hook (`pre('validate')`):**
  1. Verifies `subCategory` belongs to the chosen `category` in `PRODUCT_CATEGORIES`.
  2. Rejects `discountPrice >= price` when `discountPrice` is non-null.
- **Indexes:** Single-field indexes on `comparableGroup`, `category`, `subCategory`, `brand`, `price`, `supplier`, `verificationStatus`, `isPublished`, `isFeatured`; compound text index on `{ name: 'text', brand: 'text', manufacturer: 'text', subCategory: 'text' }`.

---

### 3.3 `Cart` (`carts`)

Source: `backend/models/Cart.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `farmer` | `ObjectId` | Yes | — | Ref: `User`, unique, indexed (one cart per farmer) |
| `items` | `[Object]` | No | `[]` | Subdocument (`_id: false`): `product` (Ref `Product`, required), `quantity` (`Number`, min `1`, `Number.isSafeInteger`), `addedAt` (`Date`, default `Date.now`) |

- **Indexes:** `_id` (PK), `farmer` (unique).

---

### 3.4 `CheckoutSubmission` (`checkoutsubmissions`)

Source: `backend/models/CheckoutSubmission.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `farmer` | `ObjectId` | Yes | — | Ref: `User` |
| `idempotencyKey` | `String` | Yes | — | Trimmed client/request key |
| `checkoutGroupId` | `String` | Yes | — | Trimmed checkout batch ID (e.g., `CHK-...`) |
| `orderNumbers` | `[String]` | No | `[]` | Created `SL-...` order numbers for idempotent replay |

- **Indexes:** Compound unique index `{ farmer: 1, idempotencyKey: 1 }`.

---

### 3.5 `Order` (`orders`)

Source: `backend/models/Order.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `orderNumber` | `String` | Yes | — | Unique, trimmed, indexed |
| `checkoutGroupId` | `String` | Yes | — | Trimmed, indexed (links orders from one checkout) |
| `idempotencyKey` | `String` | No | `''` | Trimmed, indexed |
| `farmer` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `supplier` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `farmerSnapshot` | `Object` | No | `{}` | `{ fullName, email, mobileNumber }` |
| `supplierSnapshot` | `Object` | No | `{}` | `{ businessName, fullName, email, mobileNumber, district, state }` |
| `items` | `[Object]` | Yes | — | Non-empty array validator; each item stores `product` (Ref `Product`), `productName`, `brand`, `category`, `subCategory`, `packageSize`, `unit`, `image`, `regularPrice` (min `0`), `unitPrice` (min `0`), `quantity` (safe integer min `1`), `itemSubtotal` (min `0`) |
| `orderTotal` | `Number` | Yes | — | Min `0` |
| `deliveryCharges` | `Number` | No | `0` | Min `0` |
| `paymentMethod` | `String` | No | `'cod'` | Enum: `razorpay`, `cod`; indexed |
| `paymentStatus` | `String` | No | `'pending'` | Enum: `pending`, `processing`, `paid`, `failed`, `refunded`, `partially_refunded`; indexed |
| `payment` | `ObjectId` | No | `null` | Ref: `Payment` |
| `codCollection` | `Object` | No | `{}` | `{ collected (Boolean), collectedAmount, collectedAt, collectedBy (Ref User), notes }` |
| `deliveryAddress` | `Object` | Yes | — | `recipientName` (max 120), `phoneNumber` (max 20), `addressLine` (max 300), `village` (max 100), `district` (max 100), `state` (max 100), `pincode` (max 12), `landmark` (max 150) |
| `status` | `String` | No | `'pending'` | Enum: `pending`, `accepted`, `processing`, `completed`, `rejected`, `cancelled`; indexed |
| `orderDate` | `Date` | No | `Date.now` | Indexed |
| `acceptedAt`, `processingAt`, `completedAt`, `rejectedAt` | `Date` | No | `null` | Lifecycle timestamps |
| `rejectionInfo` | `Object` | No | `{}` | `{ reason, rejectedBy (Ref User), rejectedAt }` |
| `cancellationInfo` | `Object` | No | `{}` | `{ reason, cancelledBy (Ref User), cancelledAt }` |
| `statusHistory` | `[Object]` | No | `[]` | `{ status, actor (Ref User), actorRole (farmer\|supplier\|admin), note, timestamp }` |

- **Supplier Transition Rules (`SUPPLIER_ORDER_TRANSITIONS`):**
  - `pending` → `accepted`, `rejected`
  - `accepted` → `processing`, `completed`
  - `processing` → `completed`
  - `completed`, `rejected`, `cancelled` → terminal (no transitions)
- **Indexes:** Unique `orderNumber`; single-field on `checkoutGroupId`, `idempotencyKey`, `farmer`, `supplier`, `paymentMethod`, `paymentStatus`, `status`, `orderDate`; compound `{ farmer: 1, orderDate: -1 }`, `{ supplier: 1, orderDate: -1 }`, `{ status: 1, orderDate: -1 }`.

---

### 3.6 `Payment` (`payments`)

Source: `backend/models/Payment.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `checkoutGroupId` | `String` | Yes | — | Unique, trimmed, indexed |
| `farmer` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `orders` | `[ObjectId]` | Yes | — | Refs to `Order` documents covered by this payment |
| `paymentMethod` | `String` | Yes | — | Enum: `razorpay`, `cod`; indexed |
| `status` | `String` | No | `'pending'` | Enum: `PAYMENT_STATUSES`; indexed |
| `amount` | `Number` | Yes | — | INR amount, min `0` |
| `amountInPaise` | `Number` | Yes | — | Razorpay subunit integer, min `0` |
| `currency` | `String` | No | `'INR'` | Uppercase, trimmed |
| `razorpayOrderId` | `String` | No | — | Unique, sparse, trimmed |
| `razorpayPaymentId` | `String` | No | — | Unique, sparse, trimmed |
| `razorpaySignatureVerified` | `Boolean` | No | `false` | Set `true` only after HMAC verification |
| `refundedAmount` | `Number` | No | `0` | Min `0` |
| `refunds` | `[Object]` | No | `[]` | `{ refundId, idempotencyKey, amount (min 0.01), amountInPaise (min 1), reason (max 500), status (created\|processed\|failed), initiatedBy (Ref User), createdAt, processedAt, failureReason }` |
| `refundLockAt` | `Date` | No | `null` | Concurrency guard preventing duplicate concurrent refunds |
| `failureCode`, `failureReason` | `String` | No | `''` | Populated on payment failure/cancellation |
| `paidAt` | `Date` | No | `null` | Timestamp when payment completed |
| `codCollections` | `[Object]` | No | `[]` | `{ order (Ref Order), orderNumber, collectedAmount (min 0), collectedAt, collectedBy (Ref User), notes }` |
| `statusHistory` | `[Object]` | No | `[]` | `{ status, actor (Ref User, nullable), actorRole (farmer\|supplier\|admin\|system\|webhook), note, transactionRef, timestamp }` |

- **Indexes:** Unique `checkoutGroupId`; sparse unique `razorpayOrderId`, `razorpayPaymentId`; single-field on `farmer`, `paymentMethod`, `status`; compound `{ farmer: 1, createdAt: -1 }`, `{ status: 1, paymentMethod: 1, createdAt: -1 }`.

---

### 3.7 `Delivery` (`deliveries`)

Source: `backend/models/Delivery.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `order` | `ObjectId` | Yes | — | Ref: `Order`, unique, indexed (1:1 with `Order`) |
| `checkoutGroupId` | `String` | Yes | — | Trimmed, indexed |
| `orderNumber` | `String` | Yes | — | Trimmed, indexed |
| `farmer` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `supplier` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `status` | `String` | No | `'pending'` | Enum: `pending`, `assigned`, `picked_up`, `in_transit`, `out_for_delivery`, `delivered`, `failed`, `returned`; indexed |
| `assignedPerson` | `String` | No | `''` | Trimmed, max length 120 |
| `partnerName` | `String` | No | `''` | Trimmed, max length 120 (Note: exact field name is `partnerName`, not `courierName`) |
| `partnerContact` | `String` | No | `''` | Trimmed, max length 40 |
| `trackingNumber` | `String` | No | `''` | Trimmed, max length 100, indexed |
| `estimatedDeliveryDate` | `Date` | No | `null` | Expected delivery timestamp |
| `shipmentPreparation` | `Object` | No | `{}` | `{ readyForPickup, readyAt, packageCount (min 1, default 1), weightNote (max 100), dispatchNotes (max 500), updatedBy (Ref User) }` |
| `attempts` | `[Object]` | No | `[]` | `{ attemptNumber (min 1), attemptedAt, outcome (failed\|delivered), reason, recordedBy (Ref User) }` |
| `deliveryConfirmation` | `Object` | No | `{}` | `{ confirmed, confirmedBy (Ref User), confirmedByRole (admin\|farmer\|''), confirmedAt, receiverName, note }` |
| `farmerReceiptConfirmation` | `Object` | No | `{}` | `{ confirmed, confirmedAt, note }` |
| `deliveredAt` | `Date` | No | `null` | Delivery completion timestamp |
| `history` | `[Object]` | No | `[]` | `{ status, actor (Ref User, nullable), actorRole (admin\|supplier\|farmer\|system), note, location, timestamp }` |

- **Admin Transition Rules (`ADMIN_DELIVERY_TRANSITIONS`):**
  - `pending` → `assigned`, `picked_up`, `failed`
  - `assigned` → `picked_up`, `in_transit`, `failed`
  - `picked_up` → `in_transit`, `out_for_delivery`, `delivered`, `failed`
  - `in_transit` → `out_for_delivery`, `delivered`, `failed`
  - `out_for_delivery` → `delivered`, `failed`
  - `failed` → `assigned`, `out_for_delivery`, `returned`
  - `delivered`, `returned` → terminal
- **Indexes:** Unique `order`; single-field on `checkoutGroupId`, `orderNumber`, `farmer`, `supplier`, `status`, `trackingNumber`; compound `{ supplier: 1, status: 1, createdAt: -1 }`, `{ farmer: 1, createdAt: -1 }`.

---

### 3.8 `Invoice` (`invoices`)

Source: `backend/models/Invoice.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `invoiceNumber` | `String` | Yes | — | Unique, trimmed, indexed |
| `order` | `ObjectId` | Yes | — | Ref: `Order`, unique, indexed (1:1 with `Order`) |
| `orderNumber` | `String` | Yes | — | Trimmed, indexed |
| `checkoutGroupId` | `String` | Yes | — | Trimmed, indexed |
| `farmer` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `supplier` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `farmerDetails` | `Object` | No | `{}` | Embedded snapshot + `deliveryAddress` |
| `supplierDetails` | `Object` | No | `{}` | Embedded snapshot incl. `businessName`, `gstNumber` |
| `items` | `[Object]` | No | `[]` | `productName`, `brand`, `packageSize`, `unit`, `quantity` (min 1), `unitPrice` (min 0), `itemSubtotal` (min 0) |
| `subtotal` | `Number` | Yes | — | Min `0` |
| `deliveryCharges` | `Number` | No | `0` | Min `0` |
| `finalAmount` | `Number` | Yes | — | Min `0` |
| `paymentMethod` | `String` | No | `'cod'` | Enum: `razorpay`, `cod` |
| `paymentStatus` | `String` | No | `'pending'` | Enum: `PAYMENT_STATUSES` |
| `invoiceDate` | `Date` | No | `Date.now` | Exact field name is `invoiceDate` (not `issuedAt`) |

- **Indexes:** Unique `invoiceNumber`, unique `order`; single-field on `orderNumber`, `checkoutGroupId`, `farmer`, `supplier`; compound `{ farmer: 1, invoiceDate: -1 }`, `{ supplier: 1, invoiceDate: -1 }`.

---

### 3.9 `WebhookEvent` (`webhookevents`)

Source: `backend/models/WebhookEvent.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `eventId` | `String` | Yes | — | Unique, trimmed, indexed (Razorpay event ID) |
| `eventType` | `String` | Yes | — | Trimmed event name |
| `razorpayOrderId` | `String` | No | `''` | Trimmed |
| `razorpayPaymentId` | `String` | No | `''` | Trimmed |
| `processedAt` | `Date` | No | `Date.now` | Processing timestamp |

- **Indexes:** Unique `eventId`.

---

### 3.10 `AIConversation` (`aiconversations`)

Source: `backend/models/AIConversation.js`

| Field | Type | Required | Default | Constraints / Notes |
|---|---|---|---|---|
| `userId` | `ObjectId` | Yes | — | Ref: `User`, indexed |
| `conversationId` | `String` | Yes | — | Trimmed, max length 100 |
| `language` | `String` | No | `'auto'` | Enum: `auto`, `te`, `en`, `roman-te` |
| `messages` | `[Object]` | No | `[]` | Subdocument (`_id: true`): `role` (`user \| assistant`), `content` (max 6000), `language` (`auto \| te \| en \| roman-te`), `recommendedProducts` snapshots, `relatedOrders` snapshots, `createdAt` |

- **Indexes:** Single-field `userId`; compound unique `{ userId: 1, conversationId: 1 }`; compound `{ userId: 1, updatedAt: -1 }`.

---

## 4. Entity Relationships

- **`User` → `Product` (1:N):** A supplier owns many products (`Product.supplier`).
- **`User` → `Cart` (1:1):** Each farmer has at most one cart (`Cart.farmer`, unique).
- **`User` → `CheckoutSubmission` (1:N):** Each farmer can submit multiple idempotent checkout keys.
- **`User` → `Order` (1:N as Farmer, 1:N as Supplier):** Farmers place orders; suppliers fulfil them.
- **`Payment` → `Order` (1:N):** One unified `Payment` per `checkoutGroupId` covers one or more supplier-split orders (`Payment.orders[]` and `Order.payment`).
- **`Order` → `Delivery` (1:1):** Each order has a dedicated `Delivery` record (`Delivery.order`, unique).
- **`Order` → `Invoice` (1:1):** Each eligible order generates at most one `Invoice` (`Invoice.order`, unique).
- **`User` → `AIConversation` (1:N):** Each farmer owns isolated conversation threads (`AIConversation.userId`).
- **`Cart` ↔ `Product` (M:N):** Cart items reference live products.
- **`Order` ↔ `Product` (M:N via snapshots):** Order items retain `product` `ObjectId` plus immutable price/name/unit snapshots at purchase time.

---

## 5. Database Architecture Diagram

See [database-er-diagram.mmd](diagrams/database-er-diagram.mmd) for the full Mermaid Entity-Relationship diagram showing all 10 collections, primary keys (`PK`), unique keys (`UK`), foreign keys (`FK`), and relationship cardinalities.

---

## 6. Important Database Operations & Integrity Notes

1. **Atomic Multi-Supplier Checkout:** Uses a MongoDB transaction (`CheckoutSubmission` unique key insert → conditional `stockQuantity >= qty` atomic decrement → supplier-grouped `Order` inserts → unified `Payment` → per-order `Delivery` → cart clear). If any step fails, the transaction rolls back.
2. **Idempotent Payment Verification & Webhooks:** `razorpayOrderId` / `razorpayPaymentId` sparse unique indexes and `WebhookEvent.eventId` unique index prevent double-processing of retries or duplicate webhook deliveries.
3. **Refund Concurrency Guard:** `Payment.refundLockAt` locks a payment while calling Razorpay's refund API and is released on completion or failure, preventing race-condition double refunds.
4. **Password & Token Protection:** `User.password`, `resetPasswordToken`, and `resetPasswordExpires` use `select: false` and are stripped in `toJSON`.
5. **Verified Data-Hygiene Observation (Phase 6.1 Read-Only Audit):** The live database currently contains **15 pre-existing orphaned documents** from earlier manual testing (Dec 7–8, 2026) whose parent orders and users no longer exist:
   - `5` `deliveries`
   - `5` `invoices`
   - `4` `payments`
   - `1` empty `aiconversations` document (`0` messages)
   - No records were modified or deleted during Phase 6.1 or Phase 8. Recommended safe cleanup strategy: take a MongoDB Atlas backup/export first, then verify parent references again and remove only confirmed orphans during a dedicated maintenance window.
