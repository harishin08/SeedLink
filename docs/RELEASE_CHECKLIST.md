# SeedLink – Phase 10 Release Checklist & Action Plans

**Date:** 2026-12-26 | **Branch:** `feature/ai-assistant` | **Commit:** `00ef694`

---

## 1. Release Readiness Checklist

### Completed & Verified
- [x] Backend JS syntax check: `50 / 50` files passed (`node --check`).
- [x] Frontend production build: Passed (`vite v6.4.6`, `135` modules, `3.73s`, `0` errors).
- [x] Frontend `npm audit --omit=dev`: `0` vulnerabilities.
- [x] Phase 9 non-destructive API QA: `25 / 25` passed.
- [x] Phase 10 live regression (`REG-01`–`REG-10`): `10 / 10` passed.
- [x] Razorpay confirmed strictly in **Test Mode** (`RAZORPAY_MODE: TEST`, `RAZORPAY_SECRET_SET: true`).
- [x] Baseline security headers verified (`X-Powered-By` disabled, `nosniff`, `DENY`, `strict-origin-when-cross-origin`).
- [x] Hardcoded secret scan: `0` matches across source files and `docs/`.
- [x] Documentation suite complete (`README.md` + `docs/` markdown docs + `12` Mermaid `.mmd` diagrams structurally validated).
- [x] Genuine screenshots captured: **`15 / 15`** saved in `docs/screenshots/` (`0` console errors; temporary demo data cleaned up with `EXACT_RESTORE_MATCH: true`).

### Pending External / Approval-Gated Items
- [ ] Replace `<placeholder>` team member, roll number, college, guide, and academic year fields in `README.md`.
- [ ] Configure `RAZORPAY_WEBHOOK_SECRET` in `backend/.env` and verify live signed webhook delivery (`payment.captured`, `payment.failed`, `refund.processed`).
- [ ] Complete one interactive Razorpay Checkout Test Mode popup payment and verify full + partial Admin refunds.
- [ ] Fund/replace `OPENAI_API_KEY` (currently `429 credit_balance_exhausted`) and verify live English, Telugu, Roman Telugu, and prompt-injection responses.
- [ ] Rotate Razorpay Test Mode credentials before final submission/public deployment.
- [ ] Execute backup-first cleanup of `15` pre-existing orphaned MongoDB records *(requires explicit approval — see Section 2)*.
- [ ] Create separate upgrade branch for `mongoose@9.13.6` (`mongodb: ~7.9`) to resolve backend `npm audit` critical advisories *(requires explicit approval — see Section 3)*.
- [ ] Review `git diff` and approve final commit / push.

---

## 2. Backup-First Database Cleanup Plan (15 Orphan Records)

> **Status:** Plan only. **ZERO records have been modified or deleted.** Execute only after explicit approval.

### Step 1 – Full Backup Before Any Change
Take an Atlas Snapshot **or** export the four affected collections locally using `mongodump` (never commit backups to Git):
```bash
mongodump --uri="$MONGO_URI" --collection=deliveries --collection=invoices --collection=payments --collection=aiconversations --out=./backups/seedlink-pre-cleanup-20261226
```
Verify the dump files are non-empty before proceeding.

### Step 2 – Dry-Run Verification (Read-Only)
Confirm the exact counts matching only the 15 orphaned IDs below (all verified `farmerExists: false`, missing parent `Order`/`User`):
- **`deliveries` (5):** `6b16c09f7e1dd30475e3d657`, `6b16c09f7e1dd30475e3d659`, `6b16cfc62aba9c470db6487b`, `6b16d899ac740d2a5365a348`, `6b180f188061e5e688be10e0`
- **`invoices` (5):** `6b16c0c27e1dd30475e3d681`, `6b16c0c37e1dd30475e3d687`, `6b16cfd12aba9c470db648b7`, `6b16d8bfac740d2a5365a384`, `6b180f308061e5e688be110a`
- **`payments` (4):** `6b16c09f7e1dd30475e3d654`, `6b16cfc62aba9c470db64878`, `6b16d899ac740d2a5365a345`, `6b180f188061e5e688be10dd`
- **`aiconversations` (1):** `6b18020e8061e5e688be103f` (`0` messages)

*(Retain `carts` doc `6b16bb00ad840f4f3ff01921` — it belongs to a valid existing farmer.)*

### Step 3 – Targeted Deletion (Only After Explicit Approval)
Delete strictly by `_id: { $in: [...] }` for each collection, never by broad filter.

### Step 4 – Post-Cleanup Verification & Rollback
- Re-run the read-only orphan audit script; expect `0` orphans across all collections and unchanged counts for `users` (`3`), `products` (`3`), `carts` (`1`).
- If anything looks wrong, restore immediately from the backup taken in Step 1:
  ```bash
  mongorestore --uri="$MONGO_URI" --dir=./backups/seedlink-pre-cleanup-20261226
  ```

---

## 3. Mongoose 9 Upgrade Compatibility Report & Plan

> **Status:** Investigation only. **No branch created and no dependencies changed.**

### Current Codebase Compatibility Audit
| Mongoose 9 Requirement / Change | SeedLink Status | Notes |
|---|---|---|
| **Node.js `>= 20.19.0`** | **Compatible** | Local runtime is `v24.19.0`. |
| **`pre()` hooks cannot use `next()`** | **Compatible** | Both hooks (`backend/models/User.js:105`, `backend/models/Product.js:264`) already omit `next()`. |
| **`mongoose.connect()` legacy options removed** | **Compatible** | `backend/config/db.js:25` uses `await mongoose.connect(mongoUri)` with no removed flags. |
| **`Schema.prototype.doValidate()` callback removed** | **Compatible** | `0` usages found in `backend/`. |
| **Update aggregation pipelines** | **Compatible** | `0` usages found in `backend/`. |
| **`{ new: true }` option review** | **Review during upgrade** | `5` calls (`cartController.js:391`, `orderController.js:123,539`, `paymentController.js:1238`, `supplierOrderController.js:257`) — test behavior and migrate to `{ returnDocument: 'after' }` if deprecated/warned. |

### Recommended Execution Steps (After Approval)
1. Commit or stash current `feature/ai-assistant` work first.
2. Branch off to `chore/upgrade-mongoose-9`.
3. Install `mongoose@9.13.6` inside `backend/` (resolves `mongodb: ~7.9` and clears `GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, and `GHSA-c5cf-gf4q-92vj`).
4. Run `npm --prefix backend audit --omit=dev` (expect `0` vulnerabilities).
5. Run full syntax checks (`50/50`), backend startup, transactions, checkout/cart/payment/refund/AI/delivery/invoice regression tests before merging.
