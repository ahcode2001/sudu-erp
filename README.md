# SuDu AI ERP — Production Order Dashboard

A full-stack **Production Order Dashboard** built with **Vue.js 3 (Pinia + Vite)** and **Node.js (Express + SQLite via `sql.js`)**. Designed to track, filter, search, create, and update manufacturing production orders in real time.

## Screenshots

### Dashboard UI
![SuDu ERP Dashboard 1](./screenshots/sudu1.png)
![SuDu ERP Dashboard 2](./screenshots/sudu2.png)

### Testing & Verification
| Test 1 | Test 2 |
| :---: | :---: |
| ![SuDu ERP Test 1](./screenshots/suduTest1.png) | ![SuDu ERP Test 2](./screenshots/suduTest2.png) |

| Test 3 | Test 4 |
| :---: | :---: |
| ![SuDu ERP Test 3](./screenshots/suduTest3.png) | ![SuDu ERP Test 4](./screenshots/suduTest4.png) |

> **Note:** The Render free tier spins down after inactivity, so the first API request after a period of idle time may take ~30–50 seconds to wake up.

---

## Features

* **KPI Summary Cards:** Live counts for Total Orders, Pending, In Progress, and Completed.
* **Production Queue Table:** View, search (by PO / Order ID or product name), and filter orders by status (`All`, `Pending`, `In Progress`, `Completed`).
* **Add Order Modal:** Accessible modal form with client-side and server-side validation (`zod`).
* **Status Updates:** One-click status transitions persisted to SQLite.
* **Accessibility & Responsive UI:** Skip links, ARIA live announcements, focus management, and mobile-friendly layout styled in a teal-and-mint SuDu.Ai theme.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Vue.js 3, Pinia, Vite |
| **Backend** | Node.js (>= 18.18.0), Express, CORS, Helmet, dotenv, Zod |
| **Database** | SQLite (`sql.js`) |
| **Deployment** | Vercel (frontend), Render (backend) |

---

## Project Structure

```text
sudu-erp/
├── backend/
│   ├── src/
│   │   ├── config/        # Environment configuration
│   │   ├── db/            # SQLite (sql.js) initialization & seeding
│   │   ├── middleware/    # Express middleware & error handling
│   │   ├── repositories/  # Data access layer
│   │   ├── routes/        # REST API route definitions
│   │   ├── services/      # Business logic
│   │   ├── utils/         # Helpers
│   │   ├── validators/    # Zod request schemas
│   │   ├── app.js         # Express app setup
│   │   └── server.js      # HTTP server entry point
│   └── package.json
├── frontend/
│   ├── public/
│   │   └── sudu-logo.png
│   ├── src/
│   │   ├── components/
│   │   │   ├── OrderForm.vue
│   │   │   └── OrderTable.vue
│   │   ├── stores/
│   │   │   └── orderStore.js
│   │   └── App.vue
│   └── package.json
├── .gitignore
├── vercel.json
└── README.md

```
API EndpointsBase URL (production): https://sudu-erp.onrender.comMethodEndpointDescriptionGET/api/orders?limit=100Fetch production orders and summary KPIsPOST/api/ordersCreate a new production orderPATCH/api/orders/:idUpdate an order's status (Pending, In Progress, Completed)Local Development Setup1. Clone the repositoryBashgit clone [https://github.com/ahcode2001/sudu-erp.git](https://github.com/ahcode2001/sudu-erp.git)
cd sudu-erp

2. Start the backendBashcd backend
npm install
npm run dev
The API server runs at http://localhost:3000 (or the port configured in your .env).3. Start the frontendOpen a second terminal:Bashcd frontend
npm install
npm run dev

4. Environment VariablesFor production deployment (or pointing the frontend to a different backend URL), set:Code snippetVITE_API_URL=[https://sudu-erp.onrender.com](https://sudu-erp.onrender.com)
Do not include a trailing slash. When running locally with Vite proxy or same-origin hosting, VITE_API_URL can be left empty.

Deployment
Backend (Render)
-Root Directory: backend
-Build Command: npm install
-Start Command: npm start

Frontend (Vercel)
-Root Directory: frontend
-Environment Variable: VITE_API_URL=https://sudu-erp.onrender.com (set as Config, not Secret, for Production)

Architecture & Scalability Notes
-Layered Backend: Routes, services, repositories, and validators are separated for maintainability and easier migration from sql.js to a managed relational database (e.g., PostgreSQL / Supabase).
-Persistence Caveat: On Render's free tier, the local filesystem is ephemeral—orders created in production may reset to seeded data when the container restarts. For durable production storage, swap the repository layer to PostgreSQL.

AI Usage Log
-Assisted with REST API integration, Pinia store VITE_API_URL configuration, and deployment troubleshooting (Git, GitHub, Vercel, and Render).
-Assisted with UI/CSS refinement and README documentation structure.


