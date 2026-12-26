# SeedLink – Technology Stack

This document lists the verified runtime, framework, database, integration, and tooling versions used in **SeedLink – Verified Seeds and Fertilizer Platform** on branch `feature/ai-assistant` (commit `1d1da41`). All versions were verified directly from `package.json`, `package-lock.json`, and local CLI output.

---

## 1. Runtime & Core Tooling

| Tool | Verified Version | Purpose |
|---|---|---|
| **Node.js** | `v24.19.0` | JavaScript runtime for the ES-module Express backend (also satisfies Mongoose 9's `>= 20.19.0` requirement if upgraded later) |
| **npm** | `11.17.0` | Package management and script runner for `backend/` and `frontend/` |
| **Git** | `2.55.0.windows.3` | Distributed version control (`feature/ai-assistant` branch) |
| **GitHub** | Cloud repository | Source hosting and release history (`https://github.com/harishin08/SeedLink`) |
| **Nodemon** *(dev)* | `3.1.14` (`^3.1.9` in `package.json`) | Auto-restarts backend server during local development |

---

## 2. Frontend Stack (`frontend/`)

| Technology | Declared Range | Installed Version | Purpose in SeedLink |
|---|---|---|---|
| **React** | `^19.0.0` | `19.3.1` | Component-based UI for Farmer, Supplier, and Admin portals (40 page components) |
| **React DOM** | `^19.0.0` | `19.3.1` | Browser DOM rendering |
| **React Router DOM** | `^7.18.7` | `7.18.7` | Client-side routing and role-based `ProtectedRoute` guards |
| **Vite** | `^6.2.0` | `6.4.6` | Fast dev server (`localhost:5173`), `/api` & `/uploads` proxy (`vite.config.js`), and production bundler |
| **@vitejs/plugin-react** *(dev)* | `^4.3.4` | `4.7.0` | React Fast Refresh and JSX transform |
| **Tailwind CSS** | `^4.0.9` | `4.3.5` | Utility-first responsive styling across desktop and mobile viewports |
| **@tailwindcss/vite** *(dev)* | `^4.0.9` | `4.3.5` | Native Vite integration for Tailwind CSS v4 |
| **Web Speech API** *(browser)* | Native browser API | N/A | Telugu/English voice guidance (`SpeechSynthesis`) and voice input (`SpeechRecognition`) |

---

## 3. Backend Stack (`backend/`)

| Technology | Declared Range | Installed Version | Purpose in SeedLink |
|---|---|---|---|
| **Express.js** | `^4.21.2` | `4.22.3` | REST API framework mounting 11 route modules under `/api`, custom security headers, and error middleware |
| **Mongoose** | `^8.9.5` | `8.24.12` | ODM managing 10 MongoDB collections, validation hooks, unique/text indexes, and transactions |
| **MongoDB Driver** *(via Mongoose)* | transitive | `6.20.0` | Low-level MongoDB Atlas driver *(see advisory note below)* |
| **jsonwebtoken (JWT)** | `^9.0.3` | `9.0.3` | Signed session tokens stored in `HttpOnly`, `SameSite=Lax` cookies (`seedlink_token`) with Bearer fallback |
| **bcrypt** | `^6.0.0` | `6.0.0` | Password hashing (12 salt rounds) in `User` `pre('save')` hook |
| **cookie-parser** | `^1.4.7` | `1.4.7` | Reads incoming `HttpOnly` auth cookies |
| **cors** | `^2.8.5` | `2.8.6` | Cross-origin access policy restricted to configured `CLIENT_URL` |
| **dotenv** | `^16.4.7` | `16.6.1` | Loads environment configuration from `backend/.env` (never committed) |
| **express-rate-limit** | `^8.7.5` | `8.7.5` | Rate limits authentication (`20` req/`15` min) and AI endpoints (`AI_RATE_LIMIT`) |
| **multer** | `^2.5.0` | `2.5.0` | Multipart uploads: public product images (`/uploads/products/`, max 3 MB, up to 5) & private supplier licenses (`backend/uploads/licenses/`, max 5 MB) |
| **pdfkit** | `^0.21.0` | `0.21.0` | On-demand server-side PDF invoice generation |
| **nodemailer** | `^10.6.3` | `10.6.3` | Optional SMTP delivery for forgot-password reset links |

---

## 4. External Cloud Services & Integrations

| Service | SDK / Version | Current Status | Purpose |
|---|---|---|---|
| **MongoDB Atlas** | Cloud NoSQL (via Mongoose `8.24.12`) | Connected | Persistent database storing 10 collections with multi-document ACID transactions |
| **Razorpay** | `razorpay` `2.9.8` | **Test Mode** (`KEY_ID` & `KEY_SECRET` set; `WEBHOOK_SECRET` empty) | Online order creation, Checkout popup, HMAC-SHA256 verification, full/partial refunds, and webhook handler |
| **OpenAI API** | `openai` `7.71.0` | Implemented; live quota currently `429 credit_balance_exhausted` | Farmer-only bilingual AI Assistant (`gpt-4o-mini` default) with scoped MongoDB read-only tool calling |
| **SMTP Server** *(optional)* | via `nodemailer` `10.6.3` | Not configured (`SMTP_HOST` empty) | Password reset email delivery when configured |

---

## 5. Architecture & Communication Flow

```text
Browser (React 19 + Tailwind CSS 4 + Web Speech API)
   │  Vite Dev Proxy (/api, /uploads -> http://localhost:5000)
   ▼
Express.js REST API (Node.js v24.19.0 ES Modules)
   ├── Security headers (x-powered-by disabled, nosniff, DENY, Referrer-Policy)
   ├── CORS + Raw-body Razorpay webhook route (BEFORE express.json())
   ├── JSON parser + Cookie parser + Auth/AI Rate Limiters
   ├── Auth/RBAC middleware (protect, authorizeRoles, requireApprovedSupplier)
   ├── Controllers & Services (11 route modules)
   │     ├── Razorpay SDK (Test Mode) ──► Razorpay Test API
   │     ├── OpenAI SDK (Responses API) ──► OpenAI API
   │     └── PDFKit / Multer / Nodemailer (optional)
   ▼
MongoDB Atlas (10 Mongoose Collections + Transactions)
```

---

## 6. Version & Security Notes

1. **Backend Advisories:** `npm --prefix backend audit --omit=dev` reports `2 critical` findings traced to `mongoose@8.24.12` → `mongodb@6.20.0` (`GHSA-qmhq-mh7j-xr7c` Critical, `GHSA-77w5-j825-v4qm` High, `GHSA-c5cf-gf4q-92vj` Moderate). Resolving all three requires a breaking upgrade to `mongoose@9.13.6` (`mongodb: ~7.9`) on a separate branch after final-year demo.
2. **Frontend Audit:** `npm --prefix frontend audit --omit=dev` reports **`0` vulnerabilities**.
3. **Production Bundle Size:** Vite builds `dist/assets/index-8HUZOjIh.js` at `710.25 kB` (`169.71 kB` gzip) with a standard chunk-size warning (>500 kB); code splitting is listed in [FUTURE_ENHANCEMENTS.md](FUTURE_ENHANCEMENTS.md).
4. **Source Control Hygiene:** `backend/.env`, `node_modules/`, `frontend/dist/`, and `backend/uploads/` are excluded via `.gitignore`; only placeholder-only `backend/.env.example` is tracked.
