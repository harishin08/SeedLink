# SeedLink – Future Enhancements

This document outlines realistic **proposed future enhancements** for **SeedLink – Verified Seeds and Fertilizer Platform**.

> **Implementation Distinction:** Every item listed below is a **planned / future enhancement** and is **NOT currently implemented** in branch `feature/ai-assistant` (commit `1d1da41`). For implemented modules, see [MODULE_DOCUMENTATION.md](MODULE_DOCUMENTATION.md).

---

## 1. QR-Code Product Traceability
- **Current State:** Products store textual `certificationNumber`, `certificationBody`, `manufacturingDate`, and `expiryDate` fields.
- **Proposed Enhancement:** Generate unique batch-level QR codes upon Admin approval that link farmers to a read-only authenticity verification page showing batch dates, supplier approval status, and certification authority details.

## 2. Stronger Product Authenticity Verification
- **Current State:** Admin manually reviews uploaded license filename metadata and product fields before approval; fake-product reporting is **not** implemented.
- **Proposed Enhancement:**
  - Add an authenticated **Fake Product Reporting** workflow for farmers with photo evidence and Admin moderation queue.
  - Add a secure Admin endpoint/viewer for private supplier license documents with access audit logs.
  - Integrate official government seed-certification or GST verification APIs where public APIs are available.

## 3. Expanded Multilingual Farmer Support
- **Current State:** Bilingual **Telugu & English** UI labels, Web Speech API helpers, and AI language options (`auto`, `te`, `en`, `roman-te`).
- **Proposed Enhancement:** Move UI copy into structured i18n JSON bundles (`react-i18next` or equivalent) to support Hindi, Tamil, Kannada, Marathi, and additional regional languages.

## 4. Improved AI Agricultural Assistance
- **Current State:** Farmer-only OpenAI integration (`gpt-4o-mini` default) with scoped MongoDB tool calling; live responses currently blocked by `429 credit_balance_exhausted`.
- **Proposed Enhancement:**
  - Fund/configure resilient fallback providers or cached agricultural FAQs when external API quotas are exhausted.
  - Add crop-disease image upload guidance (clearly labelled as advisory, not replacing agronomists).
  - Add seasonal sowing calendars and location-aware fertilizer dosage checklists using verified agricultural extension sources.
  - Optionally expand read-only AI assistance to Suppliers for inventory and fulfilment summaries.

## 5. Advanced Platform Analytics
- **Current State:** Admin dashboard shows aggregate user/product counts; Supplier dashboard shows product/stock/order summary counts.
- **Proposed Enhancement:** Interactive time-series charts for monthly orders, category demand, regional sales distribution, refund rates, and stock turnover.

## 6. Automated Notifications (Email / SMS / WhatsApp)
- **Current State:** Optional Nodemailer SMTP exists only for password-reset emails (`SMTP_HOST` currently unset).
- **Proposed Enhancement:** Event-driven notifications for supplier approval/rejection, product approval/rejection, order confirmation, delivery status milestones, payment/refund receipts, and supplier low-stock alerts.

## 7. Supplier Performance Analytics
- **Current State:** Suppliers receive orders and manually transition statuses; no computed SLA or fulfilment score exists.
- **Proposed Enhancement:** Track supplier acceptance time, rejection/cancellation rate, on-time dispatch rate, average farmer rating, and stockout frequency to help Admins monitor quality.

## 8. Mobile Experience & Offline-Friendly PWA
- **Current State:** Responsive React web app styled with Tailwind CSS v4 (desktop & mobile viewports).
- **Proposed Enhancement:** Add Progressive Web App (PWA) installability, cached catalog browsing for low-connectivity rural networks, route-level code splitting (`React.lazy()`) to reduce the `710 kB` bundle size, and a dedicated React Native/Flutter companion app if needed.

## 9. Production Scalability, Security & Maintenance
- **Current State:** Single Express instance, local disk uploads, MongoDB Atlas, `mongoose@8.24.12` (2 critical transitive advisories), no automated `npm test` script or CI pipeline, and Razorpay Test Mode only.
- **Proposed Enhancement:**
  - Upgrade to **`mongoose@9.13.6`** (`mongodb: ~7.9`) on a dedicated branch (`chore/upgrade-mongoose-9`) after full regression testing.
  - Move uploaded product images and private supplier licenses to encrypted cloud object storage (e.g., S3/Cloud Storage) with signed temporary URLs.
  - Add automated unit/integration test suites (`npm test`) and GitHub Actions CI (syntax, build, audit, tests).
  - Clean up the 15 pre-existing Dec 7–8 MongoDB orphan documents using the backup-first plan in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).
  - Complete Razorpay Live onboarding, signed webhook configuration, captured-refund verification, and credential rotation before any real-money deployment.
  - Add Farmer profile editing (`PATCH /api/auth/me`), Admin user directory, and Admin product deletion with soft-delete audit retention.
