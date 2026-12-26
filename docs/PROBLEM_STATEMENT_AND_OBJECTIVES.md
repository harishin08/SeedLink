# SeedLink – Problem Statement and Objectives

**Project Title:** SeedLink – Verified Seeds and Fertilizer Platform
**Institution:** Chaitanya (Deemed to be University) *(provided; pending confirmation)*
**Department:** Computer Science and Engineering (CSE)
**Academic Year:** 2026–2027 *(provided; pending confirmation)*

---

## 1. Introduction

Agriculture depends heavily on the quality of core inputs—primarily certified seeds and balanced fertilizers. While e-commerce has simplified retail shopping in many sectors, small and regional farmers often continue to rely on fragmented local distribution channels with limited digital verification, inconsistent package pricing, and language barriers. **SeedLink** addresses these operational gaps through a role-protected MERN web application combining supplier onboarding review, administrator product moderation, unit-price comparison, atomic multi-supplier ordering, payment/delivery tracking, and bilingual (Telugu & English) usability.

---

## 2. Existing System

In the conventional purchasing workflow:
- Farmers purchase seeds and fertilizers offline from local dealers or through unspecialized general marketplaces without agricultural-specific verification steps.
- Supplier business licenses and product certification numbers are checked informally, if at all, with no centralized digital audit trail.
- Products sold in different package sizes (`g`, `kg`, `mL`, `L`, `packet`, `bag`) make manual price comparison difficult.
- Order records, payment confirmations, delivery timelines, and invoices are often handled as separate paper receipts or verbal agreements.

---

## 3. Problems in the Existing System

1. **Counterfeit & Unverified Inputs:** Exposure to duplicate, expired, or uncertified seeds and fertilizers undermines yield and farmer trust.
2. **Lack of Supplier Accountability:** Without mandatory license submission and approval gating before catalog access, unverified sellers can offer questionable listings.
3. **Opaque Pricing Across Pack Sizes:** Comparing a `5 kg` discounted pack against a `10 kg` regular pack requires manual calculation per common unit.
4. **Weak Transaction & Inventory Consistency:** Concurrent or retried orders without transactional safeguards can cause overselling, duplicate orders, or mismatched payment/order statuses.
5. **Language & Accessibility Barriers:** English-only web forms create friction for Telugu-speaking farmers.
6. **Fragmented Post-Order Tracking:** Absence of unified delivery timelines, payment histories, and downloadable PDF invoices reduces transparency for both buyers and administrators.

---

## 4. Proposed System

SeedLink proposes a **centralized, verification-first MERN platform** featuring:
- **Gated Supplier Onboarding:** Mandatory business license upload stored in private server storage; suppliers cannot create, edit, or publish products until approved by an Admin.
- **Moderated Product Catalog:** Every new product—and any product undergoing material edits—requires Admin review before becoming visible to farmers.
- **Normalized Price Comparison:** Automatic calculation of effective unit price (incorporating `discountPrice`) across compatible seeds and fertilizers.
- **Atomic Multi-Supplier Checkout:** MongoDB transactions ensure idempotent order creation, conditional stock decrements, supplier-wise order splitting, unified payment tracking, and per-order delivery initialization.
- **Secure Payments & Refunds (Test Mode Verified):** Razorpay Test Mode checkout with server-side HMAC-SHA256 verification, raw-body idempotent webhooks, Cash on Delivery (COD), and concurrency-locked Admin refunds.
- **Accessibility & Farmer Assistance:** Bilingual Telugu/English UI labels, Web Speech API voice controls, and a farmer-only AI Assistant scoped strictly to approved products and the logged-in farmer's own records.

*(Note: SeedLink **reduces risk** through verification and moderation; it does not claim to completely eliminate counterfeit products outside the platform's physical inspection boundary.)*

---

## 5. Main Objective

To design, implement, test, and document a secure, role-based web platform that connects farmers with administrator-verified suppliers of agricultural seeds and fertilizers while providing transparent pricing, reliable ordering, payment/delivery tracking, and bilingual accessibility.

---

## 6. Specific Objectives

1. Implement **authentication and RBAC** across Farmer, Supplier, and Admin portals using `bcrypt` password hashing and `HttpOnly` JWT cookies.
2. Enforce **supplier license upload and admin approval workflows** prior to catalog management.
3. Enforce **product moderation and audit trails** (`submitted`, `approved`, `rejected`, re-approval on material edits).
4. Provide **search, filtering, and normalized unit-price comparison** supporting discounted pricing.
5. Implement **persistent cart management and atomic multi-supplier checkout** with idempotency keys and stock-restoration on cancellation/rejection.
6. Integrate **Razorpay Test Mode** payments, HMAC verification, COD collection, full/partial refunds, and webhook idempotency.
7. Build **6-step delivery tracking**, shipment preparation updates, receipt confirmation, and **PDFKit invoice generation**.
8. Provide **Telugu/English bilingual UI**, Web Speech API voice helpers, and a **farmer-only AI Assistant** with safe error handling.
9. Validate the platform through systematic API, security, database-integrity, and browser UI testing with documented evidence and honest limitation reporting.

---

## 7. Project Scope

### In Scope (Implemented)
- Three dedicated role portals (`Farmer`, `Supplier`, `Admin`) using React 19, Vite, Tailwind CSS 4, Express.js, and MongoDB Atlas (10 Mongoose models).
- Private license storage vs. public product image serving (`/uploads/products/`).
- Complete browse → compare → cart → checkout → order → payment → delivery → invoice workflow.
- Farmer-only bilingual AI Assistant integration (code & RBAC implemented; live responses subject to OpenAI API quota).
- Comprehensive architecture, UML, ER, DFD, testing, QA, and release documentation with 15 genuine screenshots.

### Out of Scope / Not Currently Implemented
- Physical laboratory/field inspection of seed packets and real-money production payments.
- Farmer profile editing UI/API (Farmer Profile is currently read-only).
- Admin endpoint/UI to view or download private supplier license files.
- Admin product deletion (Admin approves/rejects/unpublishes only) and Admin user directory.
- Fake-product reporting/dispute submission workflow.
- AI Assistant access for Suppliers or Admins (restricted to Farmers by design).
- Native Android/iOS mobile applications.

---

## 8. Expected Outcomes

- Farmers can discover, compare, and purchase verified seeds and fertilizers more confidently with bilingual guidance, clear tracking timelines, and downloadable PDF invoices.
- Suppliers gain a structured dashboard for inventory management, order fulfilment, and shipment preparation with transparent approval statuses.
- Administrators gain centralized oversight over supplier verification, product moderation, orders, COD collections, Razorpay refunds, and delivery assignments.
- The codebase and accompanying documentation satisfy final-year CSE academic, demonstration, and review standards.

---

## 9. Limitations

1. **External AI Quota:** Live OpenAI responses are currently blocked by `429 credit_balance_exhausted` until the API key has active credits.
2. **Payment Environment:** Only Razorpay **Test Mode** is verified; `RAZORPAY_WEBHOOK_SECRET` is currently empty and captured Test Mode refund popup testing remains pending.
3. **Backend Dependency Advisories:** `mongoose@8.24.12` (`mongodb@6.20.0`) carries advisories (`GHSA-qmhq-mh7j-xr7c` Critical, `GHSA-77w5-j825-v4qm` High, `GHSA-c5cf-gf4q-92vj` Moderate) requiring a breaking upgrade to `mongoose@9.13.6` on a separate branch.
4. **Pre-existing Test Orphans:** 15 orphaned MongoDB documents from earlier Dec 7–8 test runs remain untouched awaiting backup-first cleanup approval.
5. **Physical Authenticity Boundary:** Digital verification confirms uploaded documents and admin approval records, not the physical seal or contents of delivered bags.
6. **Academic Placeholders:** Student roll numbers and Dr. E. Aravind's official designation/qualifications still require student confirmation before final printed submission.
