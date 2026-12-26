# SeedLink – Screenshots Checklist

This checklist tracks all **15 genuine application screenshots** captured from the live running SeedLink application (`http://localhost:5173` backed by `http://localhost:5000` & MongoDB Atlas) on **2026-12-26** and saved under `docs/screenshots/`.

> **Verification & Cleanup Note:** All 15 screenshots are genuine, host-verified PNG captures with **`0` JavaScript console errors**. Screenshots `03`–`15` were captured using temporary demo accounts and a sample COD checkout, which were completely deleted immediately afterward (`EXACT_RESTORE_MATCH: true` verified against pre-capture MongoDB collection counts). No real personal information or credentials appear in any screenshot.

---

## 1. Captured Screenshots (`15 / 15`)

| # | Screen Name | Frontend Route | Saved File Path | Size | Verified Highlights | Status |
|---|---|---|---|---:|---|---|
| 1 | **Home Page** | `/` | `docs/screenshots/01-home-page.png` | `142,008 B` | Hero heading, portal links, `Backend Connected` banner | **Captured** |
| 2 | **Login & Registration** | `/login/farmer` | `docs/screenshots/02-login-registration.png` | `54,599 B` | Email/mobile & password inputs, show-password toggle, register/forgot links | **Captured** |
| 3 | **Farmer Dashboard** | `/farmer/dashboard` | `docs/screenshots/03-farmer-dashboard.png` | `335,977 B` | Bilingual Telugu/English welcome, audio guide, AI banner, action cards | **Captured** |
| 4 | **Farmer Product Marketplace** | `/farmer/products` | `docs/screenshots/04-farmer-marketplace.png` | `384,028 B` | Search bar, category tabs, filter sidebar, `5` approved products | **Captured** |
| 5 | **Product Details** | `/farmer/products/:id` | `docs/screenshots/05-product-details.png` | `377,085 B` | Discounted `₹620` (strikethrough `₹680`), `₹124/kg`, certification `TS-CERT-2026-1042`, stock `43` | **Captured** |
| 6 | **Product Comparison** | `/farmer/compare?productId=...` | `docs/screenshots/06-product-comparison.png` | `252,658 B` | Normalized unit pricing (`₹124/kg` discounted vs `₹120/kg` lowest badge) | **Captured** |
| 7 | **Shopping Cart** | `/farmer/cart` | `docs/screenshots/07-shopping-cart.png` | `285,977 B` | `2` items, `3` units, `₹1,998` total, Checkout CTA | **Captured** |
| 8 | **Checkout** | `/farmer/checkout` | `docs/screenshots/08-checkout.png` | `259,460 B` | Delivery address form, COD & Razorpay options, order summary (`₹1,998`) | **Captured** |
| 9 | **Order Tracking** | `/farmer/orders/:orderId/delivery` | `docs/screenshots/09-order-tracking.png` | `274,752 B` | `SL-20261226-A8B098`, `SLTRK-56442364`, `AgriExpress Logistics`, `On the Way` (4/6 steps) | **Captured** |
| 10 | **Payment History** | `/farmer/payments` | `docs/screenshots/10-payment-history.png` | `246,227 B` | `CHK-20261226-5A3EB7`, `₹1,639 INR`, COD Pending, summary counters | **Captured** |
| 11 | **Supplier Dashboard** | `/supplier/dashboard` | `docs/screenshots/11-supplier-dashboard.png` | `131,164 B` | `GreenField Verified Seeds`, Approved badge, stats (`4` total, `3` approved, `1` pending, `1` low stock) | **Captured** |
| 12 | **Supplier Product Management** | `/supplier/products` | `docs/screenshots/12-supplier-products.png` | `129,061 B` | `4` supplier products with `Approved` & `Pending` badges and stock counts | **Captured** |
| 13 | **Supplier Orders** | `/supplier/orders` | `docs/screenshots/13-supplier-orders.png` | `121,178 B` | `SL-20261226-A8B098`, `Accepted` / `Pending` / `COD`, `₹1,639` | **Captured** |
| 14 | **Admin Dashboard** | `/admin/dashboard` | `docs/screenshots/14-admin-dashboard.png` | `100,963 B` | Live user & catalog stats (`7` users, `7` products, pending queues) | **Captured** |
| 15 | **Admin Supplier Verification** | `/admin/dashboard` (queue section) | `docs/screenshots/15-admin-supplier-verification.png` | `107,522 B` | `Deccan Agro Inputs`, license filename `deccan-agro-license.pdf`, `Approve` / `Reject` actions | **Captured** |

---

## 2. Optional Bonus Screenshots (Not Required for Core 15)

- `docs/screenshots/16-ai-assistant.png` — `/farmer/ai` *(live reply currently blocked by OpenAI `429 credit_balance_exhausted`)*
- `docs/screenshots/17-razorpay-test-popup.png` — Razorpay **Test Mode** checkout modal *(interactive popup)*
- `docs/screenshots/18-invoice-pdf-sample.png` — Sample PDF invoice from `/farmer/invoices`
- `docs/screenshots/19-mobile-responsive.png` — Mobile viewport (`390×844`) view

---

## 3. Verification Note on Product Comparison Route

- During live browser verification, `/farmer/compare` automatically loads the comparison table via `?productId=<id>` (the `?ids=...` query parameter opens the unselected empty dropdown state).
