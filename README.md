# SeedLink – Verified Seeds and Fertilizer Platform

**SeedLink** is a full-stack MERN web application designed to connect farmers with verified sellers of agricultural seeds and fertilizers.

> **Current Stage:** Phase 1 – Project Setup & Environment Configuration

---

## Project Overview

SeedLink aims to eliminate counterfeit and low-grade agricultural inputs by providing a trusted digital marketplace with verified suppliers, product quality checks, and transparent order tracking.

### Phase 1 Completed Foundation
- Responsive React + Vite + Tailwind CSS landing page (`frontend/`).
- Green-and-white agricultural marketplace UI with navigation bar, hero section, Farmer/Supplier entry UI previews, product category preview cards, About section, and contact footer.
- Express.js REST API server (`backend/`) with CORS, JSON parsing, `dotenv`, Nodemon, and centralized error handling.
- MongoDB Atlas connection module (`backend/config/db.js`) ensuring the server starts only after a successful database connection.
- Frontend-to-backend integration via Vite `/api` proxy and reusable API service (`frontend/src/services/api.js`) displaying live `GET /api/health` status.
- GitHub-ready `.gitignore` and environment variable template (`backend/.env.example`).

### Upcoming Phases (Planned)
- Farmer & Supplier registration and JWT authentication
- Admin dashboard and supplier/product verification workflow
- Full product catalog & search filtering
- Shopping cart, checkout, and payment integration
- Order management & delivery tracking

---

## Technology Stack

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, Mongoose
- **Development Tools:** Visual Studio Code, Git & GitHub, Postman, Nodemon

---

## Folder Structure

```text
SeedLink/
├── frontend/
│   ├── public/
│   │   └── seedlink-icon.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── AboutSection.jsx
│   │   │   ├── BackendStatusCard.jsx
│   │   │   ├── CategoryPreview.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── Hero.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── SeedLinkLogo.jsx
│   │   ├── pages/
│   │   │   └── HomePage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── healthController.js
│   ├── middleware/
│   │   └── errorMiddleware.js
│   ├── models/
│   ├── routes/
│   │   └── healthRoutes.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB Atlas** account and cluster connection string
- **Git**

---

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <your-github-repository-url>
cd SeedLink
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file inside `backend/` based on `backend/.env.example`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

> **Note:** Never commit `.env` or actual MongoDB credentials to GitHub. The backend will refuse to start if `MONGO_URI` is missing or invalid.

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

---

## Running the Application

Open two terminal windows:

### Start the Backend Server (with Nodemon)
```bash
cd backend
npm run dev
```
For production mode:
```bash
npm start
```

Expected console output:
```text
MongoDB connected successfully: <your-cluster-host>
SeedLink backend server running on http://localhost:5000
```

### Start the Frontend Development Server
```bash
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API Endpoints (Phase 1)

| Method | Endpoint | Description | Expected Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Root API welcome status | `{ "success": true, "message": "Welcome to the SeedLink API", ... }` |
| `GET` | `/api/health` | Backend health check | `{ "success": true, "message": "SeedLink backend is running" }` |

You can test these endpoints in your browser, `curl`, or **Postman** (`http://localhost:5000/api/health`).
