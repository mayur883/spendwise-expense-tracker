# SpendWise — Personal Expense & Budget Tracker (MERN Stack)

SpendWise is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) application that helps individuals track daily income and expenses, enforce monthly category budgets with real-time spending alerts, and understand cashflow habits through interactive charts and MongoDB aggregation pipelines.

---

## Problem Statement

Many people lose track of recurring subscriptions, small dining purchases, and category overspending until the end of the month. SpendWise solves this with a fast, distraction-free personal finance workspace that unifies:

1. **Structured Transaction Tracking** — Log income and expenses with categories, payment methods, notes, and tags.
2. **Proactive Monthly Budgets** — Define per-category monthly spending limits and see live utilization bars (`On Track`, `Near Limit` at 80%, `Over Budget` at 100%).
3. **Actionable Analytics** — Spot month-over-month income/expense swings, savings rates, category breakdowns, and 6-month cashflow trends.

---

## Features & Workflows

- **Authentication & User Scoping**
  - Register / Sign In / Sign Out using JWT authentication (`bcryptjs` 12-round password hashing).
  - Automatic provisioning of 13 sensible default income/expense categories for every new account.
  - One-click **Try Demo Account** (`demo@spendwise.app` / `Demo1234!`) seeded with 5 months of realistic data.
  - All API queries are strictly scoped by authenticated `userId`.
- **Dashboard Analytics (MongoDB Aggregation Pipelines)**
  - Monthly KPI cards: Total Income, Total Expenses, Net Cashflow & Savings Rate, and Overall Monthly Goal Usage.
  - Month-over-month percentage deltas.
  - Interactive 6-month **Income vs. Expenses** grouped bar chart with hover tooltips.
  - **Spending by Category** donut chart with percentages and legend.
  - **Budget Watchlist** highlighting the highest-utilized categories and **Recent Transactions** table.
- **Transactions (Full CRUD + Server-Side Querying)**
  - Add, edit, and delete income or expense records via accessible native `<dialog>` modals.
  - Server-side debounced search (title, notes, tags), filtering (type, category, payment method, month or all-time), sorting (title, date, amount), and pagination.
  - Safe **CSV Export** with RFC-4180 escaping and spreadsheet formula-injection protection.
- **Monthly Budgets**
  - Upsert per-category monthly limits enforced by a unique compound index (`userId + categoryId + month`).
  - Live `spent`, `remaining`, `percentUsed`, and alert status computed via MongoDB `$aggregate`.
  - One-click **Copy Last Month** bulk upsert endpoint.
- **Categories & Preferences**
  - Full CRUD for custom color-coded income/expense categories.
  - Referential integrity check: prevents deleting categories currently referenced by transactions (`409 Conflict`).
  - Update display name, currency (`USD`, `INR`, `EUR`, `GBP`, `CAD`, `AUD`), overall monthly goal, and theme (`System`, `Light`, `Dark`).
- **Zero-Setup Local Development**
  - Connects to any `MONGO_URI` (local MongoDB or Atlas).
  - In development, automatically falls back to `mongodb-memory-server` and seeds the demo account if `MONGO_URI` is empty or unreachable.

---

## Technologies Used

| Layer | Technology |
| --- | --- |
| **Database** | MongoDB, Mongoose 8, `mongodb-memory-server` (tests & zero-setup dev) |
| **Backend** | Node.js (ESM), Express 5, Zod validation, JWT, `bcryptjs`, Helmet, CORS, Morgan, `express-rate-limit` |
| **Frontend** | React 19, Vite 6, React Router 7, Lucide Icons, custom responsive CSS & SVG charts |
| **Testing** | Node.js built-in test runner (`node:test`, `node:assert`), Supertest |

---

## Application Architecture

```mermaid
flowchart LR
  UI["React 19 + Vite Client\n(Pages, Contexts, Native Dialogs, SVG Charts)"]
  API["Express 5 REST API\n(Helmet, CORS, Rate Limit, Auth, Zod Validation)"]
  DB[("MongoDB / Mongoose\n(Users, Categories, Transactions, Budgets)")]

  UI -->|"JSON over HTTP + Bearer JWT\n(/api proxy in dev)"| API
  API -->|"Mongoose ODM & $aggregate pipelines"| DB
```

### Project Structure

```text
.
├── package.json                     # Root scripts (install:all, dev, build, start, seed, test)
├── server/
│   ├── .env.example                 # Environment template
│   ├── src/
│   │   ├── config/                  # env.js, db.js (MONGO_URI + dev memory fallback)
│   │   ├── models/                  # User, Category, Transaction, Budget schemas & indexes
│   │   ├── middleware/              # auth.js, validate.js (Zod), errorHandler.js
│   │   ├── validators/              # Request validation schemas
│   │   ├── controllers/             # Auth, Category, Transaction, Budget, Analytics logic
│   │   ├── routes/                  # Modular Express routers
│   │   ├── utils/                   # ApiError, asyncHandler, dateUtils, defaultCategories
│   │   ├── app.js                   # Express app factory (testable without listen)
│   │   ├── server.js                # Entry point & graceful shutdown
│   │   └── seed.js                  # Standalone & reusable demo data seeder
│   └── tests/
│       └── api.test.js              # Automated integration test suite
└── client/
    ├── vite.config.js               # Dev proxy (/api -> http://localhost:5000)
    └── src/
        ├── api/client.js            # Fetch wrapper, JWT header, 401 handling, CSV export
        ├── context/                 # AuthContext, ThemeContext, ToastContext
        ├── components/              # Layout, Modal, ConfirmDialog, Charts, Form Modals
        ├── pages/                   # Auth, Dashboard, Transactions, Budgets, Categories, Settings
        ├── utils/format.js          # Currency, date, and month utilities
        └── index.css                # Design tokens, light/dark themes, responsive layout
```

---

## REST API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | API health check |
| `POST` | `/api/auth/register` | No | Create account + seed default categories |
| `POST` | `/api/auth/login` | No | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Yes | Fetch authenticated user profile |
| `PATCH` | `/api/auth/profile` | Yes | Update name, currency, or monthly goal |
| `GET` | `/api/categories` | Yes | List categories with transaction counts |
| `POST` | `/api/categories` | Yes | Create custom category |
| `PATCH` | `/api/categories/:id` | Yes | Update category name/color/icon |
| `DELETE` | `/api/categories/:id` | Yes | Delete unused category (409 if referenced) |
| `GET` | `/api/transactions` | Yes | List with search, filters, sort, pagination & summary |
| `GET` | `/api/transactions/export` | Yes | Export filtered transactions as safe CSV |
| `POST` | `/api/transactions` | Yes | Create transaction (validates category type match) |
| `GET` | `/api/transactions/:id` | Yes | Fetch single transaction |
| `PATCH` | `/api/transactions/:id` | Yes | Update transaction |
| `DELETE` | `/api/transactions/:id` | Yes | Delete transaction |
| `GET` | `/api/budgets?month=YYYY-MM` | Yes | List monthly budgets with live spent aggregation |
| `PUT` | `/api/budgets` | Yes | Create or update a category's monthly budget |
| `POST` | `/api/budgets/copy` | Yes | Copy budgets from one month to another |
| `DELETE` | `/api/budgets/:id` | Yes | Delete a monthly budget |
| `GET` | `/api/analytics/dashboard?month=YYYY-MM` | Yes | Dashboard KPIs, 6-month trend, category breakdown, alerts |

---

## Setup & Installation

### Prerequisites

- **Node.js** 18+ (tested with Node.js `v22.24.0`)
- **npm** 9+
- **MongoDB** (optional for development — local MongoDB or MongoDB Atlas URI; if omitted, dev mode uses `mongodb-memory-server`)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example env file and update values as needed:

```bash
cp server/.env.example server/.env
```

Key variables in `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=                   # Set local/Atlas URI for persistent storage
USE_MEMORY_DB=true           # Set false in production
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

---

## Running the Application

### Development Mode (API + React Frontend)

```bash
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000/api/health
- **Demo Credentials:** `demo@spendwise.app` / `Demo1234!`

*(If using an external `MONGO_URI`, seed the demo user anytime with `npm run seed`.)*

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

### Automated Integration Tests

```bash
npm test
```

Runs `server/tests/api.test.js` against an isolated in-memory MongoDB instance covering health checks, auth/JWT, duplicate handling, profile updates, category CRUD & referential checks, transaction CRUD & validation, CSV formula-injection neutralization, budget aggregation/copying, dashboard analytics, and error responses (`400`/`401`/`404`/`409`).

---

## Screenshots / Demonstration

- `docs/screenshots/dashboard.png` — Financial Overview Dashboard (light & dark mode)
- `docs/screenshots/transactions.png` — Searchable & filterable Transactions table + modal
- `docs/screenshots/budgets.png` — Monthly Budgets with progress bars & alert states
- Live Demo URL: 


---

## AI Development Experience (Code0 VS Code Extension)

| # | Development Activity | How Code0 Helped | What I Independently Verified | Final Outcome |
| --- | --- | --- | --- | --- |
| 1 | **Codebase Walkthrough & Architecture Review**: Asked Code0 to explain the Express 5 request pipeline (`server/src/app.js` → `validate.js` → controllers → `errorHandler.js`). | Explained the order of middleware, how Zod validates requests, how controllers handle them and how errors become HTTP responses. | Read `app.js`, `validate.js`, one controller and `errorHandler.js`. Confirmed that validated query values are stored in `req.validated`, because `req.query` is read-only in Express 5. | I can trace a request from route to response. [Add anything Code0 got wrong, or "No code changes needed."] |
| 2 | **MongoDB Aggregation Audit**: Asked Code0 to review `analyticsController.js` and `budgetController.js` for empty months, division by zero and timezone drift. | "Found no issues." | Ran `npm test` ([X] passed, [Y] failed), checked an empty month and tested transactions on the first and last day of a month. |
| 3 | **React Component Enhancement**: Used Code0 to add a date-range filter to the Transactions page. | [Which files it changed and what it added.] | Ran `npm run build` and `npm test` ([result]), then tested boundary dates, combined filters and CSV export in the browser. | Date-range filter works with search, category filters and CSV export; boundary dates are included. No fixes needed.|
| 4 | **Automated Test Expansion**: Used Code0 to write cross-user data isolation (IDOR) tests in `server/tests/api.test.js`. | Generated tests where a second user tries to access the first user's transactions, budgets and categories. | Reviewed the assertions and ran `npm test` (13 passed, 0 failed). | Added [13] tests. [No access problems found / Found and fixed: passed: 13 tests, 0 failures.] |



---

## Known Limitations & Future Improvements

- **In-memory dev fallback is ephemeral:** When running without `MONGO_URI`, data resets every time the server restarts. Configure local MongoDB or MongoDB Atlas for persistence.
- **No recurring transactions yet:** Monthly fixed bills (rent, subscriptions) are entered manually or seeded; scheduled/recurring rules would be a strong next milestone.
- **Single-currency ledger:** Changing the display currency reformats amounts visually without live FX conversion.
- **Client-side auth storage:** JWT is stored in `localStorage` for simplicity in this demo; a production deployment should consider `HttpOnly; Secure; SameSite` cookies with refresh-token rotation.
- **Receipt attachments:** OCR receipt uploads and file storage (e.g. S3/Cloudinary) are not yet included.
