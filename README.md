# Habitify

A clean, full-stack daily habit tracker built with the **MERN stack** (MongoDB, Express.js, React, Node.js).

Habitify focuses on reliable backend engineering and a calm, distraction-free UI: HttpOnly cookie JWT authentication, rotating CSRF protection, strict user data isolation, idempotent daily completion tracking, DST-safe streak calculations, Light & Dark Mode, and automated integration tests.

---

## Features

- **Authentication & Security**: Username/password registration and login, `bcryptjs` password hashing, `HttpOnly` JWT cookies, rotating double-submit CSRF tokens, rate-limited auth endpoints, and strict `req.user.id` resource isolation.
- **Daily Habit Management**: Create, edit, archive, restore, and delete daily habits with category, priority (`low` / `medium` / `high`), description, and start date.
- **Idempotent Completions & Streaks**: Toggle today's completion with database-level duplicate prevention (`{ habitId, date }` unique index) and automatic current & best streak calculation.
- **Dashboard & Analytics**: Real-time completed/remaining counts, completion rate, top active streak, 7-day completion bar chart, and priority distribution breakdown.
- **Light & Dark Mode**: Full theme system with `localStorage` persistence, system preference fallback, and zero-flash initialization.

---

## Screenshots

> Captured from the running application using a local demo account (`habitify_demo` available for local testing).

### Authentication
![Habitify Login](docs/screenshots/login-light.png)

### Today's Habits
![Today's Habits (Light Mode)](docs/screenshots/habits-light.png)

### Dashboard
![Dashboard (Light Mode)](docs/screenshots/dashboard-light.png)

### Create Habit
![Create Habit (Light Mode)](docs/screenshots/create-habit-light.png)

### Profile
![Profile (Light Mode)](docs/screenshots/profile-light.png)

### Dark Mode

**Today's Habits (Dark Mode)**
![Today's Habits (Dark Mode)](docs/screenshots/habits-dark.png)

**Dashboard (Dark Mode)**
![Dashboard (Dark Mode)](docs/screenshots/dashboard-dark.png)

---

## Project Origin & Attribution

- **Original Team Project (July 2025)**: Originally created during a 30-day MERN stack implant training programme by:
  - [hari7niv (HARI NIVEDHAN P)](https://github.com/hari7niv)
  - [lokesh230307 (Lokesh S)](https://github.com/lokesh230307)
  - [Shailesh-github3 (Shailesh Kumar G)](https://github.com/Shailesh-github3/)

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 (JavaScript), Vite 7, React Router DOM 7, Recharts 3 |
| **Backend** | Node.js, Express 5, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`, `cors`, `dotenv` |
| **Database** | MongoDB + Mongoose 8 |
| **Testing & Quality** | Node.js built-in test runner (`node:test`), isolated `mongod` test harness, ESLint 9 |
| **Deployment Target** | Vercel (Frontend + `/api/*` rewrite) + Render (Backend) + MongoDB Atlas |


## Architecture Overview

### 1. System & Request Flow

```mermaid
flowchart LR
    Browser["React SPA (Vite / Vercel)"] -->|"Same-origin /api/* + Cookies + X-CSRF-Token"| Proxy["Vite Dev Proxy / Vercel Rewrite"]
    Proxy --> Express["Express App (backend/app.js)"]
    Express --> Security["cors -> express.json -> cookieParser -> verifyCsrf"]
    Security --> Routes["Routes (/api/auth, /api/habits, /api/dashboard)"]
    Routes --> Auth["requireAuth (JWT) / authLimiter / validateObjectId"]
    Auth --> Controllers["Controllers + utils/streakCalculator.js"]
    Controllers --> Mongoose["Mongoose Models (User, Habit, HabitLog)"]
    Mongoose --> MongoDB["MongoDB (Local / Atlas)"]
```

### 2. Database Schema Design

```mermaid
erDiagram
    USER ||--o{ HABIT : owns
    HABIT ||--o{ HABIT_LOG : "tracks daily"
    USER ||--o{ HABIT_LOG : logs

    USER {
        ObjectId _id PK
        string username UK
        string password "bcrypt hash (select: false)"
        datetime createdAt
        datetime updatedAt
    }

    HABIT {
        ObjectId _id PK
        ObjectId userId FK
        string title
        string description
        string category
        string priority "low | medium | high"
        string startDate "YYYY-MM-DD"
        boolean isArchived
        datetime createdAt
        datetime updatedAt
    }

    HABIT_LOG {
        ObjectId _id PK
        ObjectId habitId FK
        ObjectId userId FK
        string date "YYYY-MM-DD (unique with habitId)"
        datetime createdAt
    }
```

### 3. Authentication & CSRF Flow

```mermaid
sequenceDiagram
    participant U as React Client
    participant API as Express Backend
    participant DB as MongoDB

    U->>API: POST /api/auth/login { username, password }
    API->>DB: Find user + bcrypt.compare()
    DB-->>API: Valid user
    API-->>U: 200 OK + Set-Cookie: token (HttpOnly, SameSite=Lax) + csrfToken
    U->>API: PUT /api/habits/:id/completions/2026-11-27 (Cookie + X-CSRF-Token)
    API->>API: verifyCsrf() + requireAuth() -> req.user.id
    API->>DB: Upsert HabitLog scoped by { habitId, userId: req.user.id, date }
    DB-->>API: Saved
    API-->>U: 200 OK { completed: true }
```

---

## Architectural Decisions:

### 1. HttpOnly Cookie JWT + Same-Origin Proxy/Rewrite (instead of `localStorage`)
- **Why**: Storing JWTs in `localStorage` exposes them to any XSS script. Putting the JWT in an `HttpOnly` cookie prevents JavaScript from reading the token, while Vite's `server.proxy` (dev) and Vercel's `/api/*` rewrite (prod) keep frontend and backend on the **same origin** so `SameSite=Lax` cookies work reliably without third-party cookie blocking.
- **Strengths**: Immune to `localStorage` token theft; works cleanly with `credentials: 'include'`.
- **Trade-offs / Limitations**: Cookie-based auth requires CSRF protection on mutating routes (handled via double-submit `csrfToken` cookie + `X-CSRF-Token` header) and relies on Vercel's proxy latency in production.

### 2. Separate `HabitLog` Collection with `YYYY-MM-DD` Strings (instead of embedded array or `Date` timestamps)
- **Why**: Storing completion dates inside an array on `Habit` causes unbounded document growth and harder cross-habit dashboard queries. Storing `HabitLog` documents with a unique compound index `{ habitId: 1, date: 1 }` prevents duplicate completions at the database level. Using `YYYY-MM-DD` calendar strings (supplied from the user's local date) avoids UTC midnight day-shift bugs across timezones.
- **Strengths**: Fast `O(1)` duplicate prevention, clean cascade delete (`HabitLog.deleteMany`), and DST-safe streak calculation in `utils/streakCalculator.js`.
- **Trade-offs / Limitations**: Requires a second query (or `$lookup`) to join habits with logs; currently supports **daily habits only** (weekday schedules and weekly goals are not yet implemented).

### 3. Pragmatic MVC (`routes` -> `controllers` -> `models` + `utils`)
- **Why**: For an intermediate MERN app, adding a full repository/service layer on top of simple CRUD creates unnecessary boilerplate. Separating `app.js` from `server.js` makes the Express app importable in tests without binding a port, while pure domain logic (like `streakCalculator.js` and `validators.js`) is extracted into `utils/` for fast unit testing.
- **Strengths**: Easy to read, onboard, and unit-test without over-engineering.
- **Trade-offs / Limitations**: If business logic grows significantly (e.g., notifications, teams, billing), extracting a dedicated `services/` layer would be warranted.

### 4. In-Memory Rate Limiting (`express-rate-limit`)
- **Why**: Protects `/api/auth/login` and `/api/auth/register` from brute-force attempts with zero external infrastructure.
- **Trade-offs / Limitations**: In-memory counters reset on server restart and do not share state across multiple backend instances. Moving to a Redis store (`rate-limit-redis`) is recommended if scaling horizontally.

### Known Limitations & Planned Improvements
- **No email / password reset flow**: `User` currently uses `username` + `password` only.
- **No refresh token rotation / token revocation list**: Logging out clears the cookie client-side, while existing JWTs remain valid until `JWT_EXPIRES_IN` expires.
- **Daily habits only**: Custom weekday schedules (e.g., Mon/Wed/Fri) and weekly frequency targets are deferred.
- **Frontend automated tests**: Backend has 29 automated unit/integration tests; React component tests (Vitest + Testing Library) are not yet added.

---

## Project Structure

```text
Habitify/
├── backend/
│   ├── config/db.js                  # MongoDB connection helper
│   ├── controllers/                  # auth, habit, dashboard controllers
│   ├── middleware/                   # auth, csrf, rateLimit, validateObjectId, errorHandler
│   ├── models/                       # User.js, Habit.js, HabitLog.js
│   ├── routes/                       # authRoutes.js, habitRoutes.js, dashboardRoutes.js
│   ├── utils/                        # streakCalculator.js, validators.js
│   ├── tests/                        # 7 test suites (node:test + isolated mongod)
│   ├── app.js                        # Express app configuration (testable)
│   ├── server.js                     # DB connection + HTTP server entry point
│   └── .env.example
├── src/
│   ├── api/client.js                 # Shared fetch wrapper (cookies + X-CSRF-Token)
│   ├── context/AuthContext.jsx       # Session state (/api/auth/me)
│   ├── utils/date.js                 # Local YYYY-MM-DD helper
│   ├── css/                          # Minimal white component styles
│   ├── App.jsx                       # Router + PrivateRoute protection
│   ├── Login.jsx, Good.jsx, box.jsx, addForm.jsx, dashboard.jsx, dashbox.jsx, Profile.jsx
├── eslint.config.js                  # Unified ESLint config (React + Node backend)
├── vercel.json                       # Vercel /api/* rewrite + SPA fallback
└── vite.config.js                    # Vite /api dev proxy
```

---

## REST API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check (`{ status: "ok" }`) |
| `POST` | `/api/auth/register` | Public (Rate Limited) | Create account, set HttpOnly `token` + `csrfToken` cookies |
| `POST` | `/api/auth/login` | Public (Rate Limited) | Verify credentials, set HttpOnly `token` + `csrfToken` cookies |
| `POST` | `/api/auth/logout` | Public | Clear `token` cookie |
| `GET` | `/api/auth/me` | `requireAuth` | Return current user (`{ userId, username }`) |
| `GET` | `/api/habits?archived=false&date=YYYY-MM-DD` | `requireAuth` | List user's habits with `completedOnDate` & streaks |
| `POST` | `/api/habits` | `requireAuth` + CSRF | Create a new daily habit |
| `PATCH` | `/api/habits/:id` | `requireAuth` + CSRF | Update habit fields or `isArchived` |
| `DELETE` | `/api/habits/:id` | `requireAuth` + CSRF | Delete habit and cascade-delete its `HabitLog`s |
| `PUT` | `/api/habits/:id/completions/:date` | `requireAuth` + CSRF | Idempotently mark habit complete for `date` (rejects future/archived) |
| `DELETE` | `/api/habits/:id/completions/:date` | `requireAuth` + CSRF | Idempotently remove completion for `date` |
| `GET` | `/api/dashboard/summary?today=YYYY-MM-DD` | `requireAuth` | Today's completed/remaining, rate, top streak, 7-day progress |

---

## Local Setup (Fresh Clone)

### Prerequisites
- Node.js `v20+` (tested on `v24.13.1`)
- MongoDB Community Server (local) or a MongoDB Atlas URI

### 1. Install Dependencies
```bash
# Frontend (root)
npm install

# Backend
cd backend
npm install
```

### 2. Configure Environment Variables
```bash
cd backend
cp .env.example .env
```
Edit `backend/.env`:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/HabitTracker
CLIENT_URL=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
AUTH_RATE_LIMIT_MAX=20
```

### 3. Run Locally
```bash
# Terminal 1 — Start MongoDB (Windows Admin terminal) and Backend
net start MongoDB
cd backend
npm run dev

# Terminal 2 — Start Frontend (root)
npm run dev
```
Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` to `http://localhost:3000`.

---

## Running Tests & Quality Checks

```bash
# Backend unit & integration tests (uses an isolated temporary mongod instance)
cd backend
npm test

# Lint (frontend + backend)
npm run lint

# Frontend production build
npm run build
```

---

## Deployment (Vercel + Render + MongoDB Atlas)

1. **MongoDB Atlas**: Create a free M0 cluster, create a database user, and copy the connection string into Render's `MONGODB_URI`.
2. **Render (Backend)**:
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Set env vars: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL=https://<your-vercel-app>.vercel.app`.
3. **Vercel (Frontend)**:
   - Update `vercel.json` destination URL (`https://habitify-api.onrender.com/api/$1`) to your actual Render URL.
   - Deploy the repository root (`npm run build` -> `dist`).
