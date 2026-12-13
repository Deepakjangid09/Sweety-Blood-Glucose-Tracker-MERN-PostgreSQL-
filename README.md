
# Sweety — Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking web application built with **Node.js + Express**, **PostgreSQL**, and **React (Vite)**. A patient can register and sign in, record up to 4 glucose readings per day across meal-based slots, view paginated history, inspect Daily, Month-to-date, and Monthly (previous month) summary reports, and track month-to-date trends on a line chart.

## Features

- **Authentication**: Sign up with name, email, and password (hashed with `bcrypt`), log in with JWT, and strict per-user data isolation.
- **Readings CRUD & Validation**:
  - Four daily slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`
  - Required integer glucose value between `40` and `600` mg/dl
  - At most 1 reading per slot per date and 4 readings per date
  - Future dates rejected
  - Clear inline validation messages in both API responses and the React UI
- **Reports**:
  - **Daily**: Selected date (`15 Oct 2026`), highest, lowest, average (rounded to 1 decimal), reading count, and ordered slot list
  - **Month-to-date**: 1st of the selected month to the selected date (`1 Oct - 15 Oct 2026`)
  - **Monthly**: Entire previous month (`1 Sep - 30 Sep 2026`)
  - Friendly empty state when no readings exist
- **Bonus Features Included**:
  - Pagination on `GET /api/readings?page=1&limit=20`
  - Month-to-date trend line chart with Recharts
  - `docker-compose.yml` for PostgreSQL, API server, and React frontend
  - Frontend tests with React Testing Library (`client/src/components/ReadingForm.test.jsx`)

## Project Structure

```text
├── server/          # Express API, PostgreSQL schema/seed, Vitest + Supertest suite
├── client/          # React + Vite frontend, Recharts, React Testing Library suite
├── docker-compose.yml
├── .env.example
└── package.json
```

## How to Install

### Prerequisites
- Node.js 20+ (tested on Node 24)
- PostgreSQL 15+ (or Docker Desktop)

### 1. Install dependencies

```bash
npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables

Copy `.env.example` to `server/.env` (and optionally `client/.env` if not using the Vite proxy):

```bash
cp server/.env.example server/.env
```

Update `DATABASE_URL` and `JWT_SECRET` in `server/.env` as needed.

## How to Set Up the Database

Make sure PostgreSQL is running and the `sweety` database exists (for example, `createdb sweety`), then initialize the schema and run the seed script:

```bash
npm --prefix server run db:init
npm --prefix server run seed
```

The seed script creates a demo patient account with sample readings across today, the current month, and the previous month:

- **Email**: `demo@sweety.app`
- **Password**: `Password123!`

## How to Run Server, Client, and Tests

### Run in development (two terminals)

```bash
# Terminal 1: Start Express API on http://localhost:5000
npm --prefix server run dev

# Terminal 2: Start React Vite dev server on http://localhost:5173
npm --prefix client run dev
```

Vite proxies `/api/*` requests to `http://localhost:5000` automatically.

### Run with Docker Compose

```bash
docker compose up --build
```

Once healthy, seed the demo user inside the running server container:

```bash
docker compose exec server node src/db/seed.js
```

Then open `http://localhost:5173`.

### Run tests

Backend integration tests run against an in-memory PostgreSQL engine (`pg-mem`) via Supertest, and frontend tests run with Vitest + React Testing Library:

```bash
# Backend API & report tests
npm --prefix server test

# Frontend ReadingForm validation tests
npm --prefix client test
```

## Notes

### Assumptions
- **Calendar Dates & Timezone**: Readings are stored as PostgreSQL `DATE` values (`YYYY-MM-DD`) and parsed without timezone shifting. "Date cannot be in the future" is evaluated against the server's local calendar date (`getLocalTodayString()`). In a multi-timezone deployment, passing or storing the patient's preferred IANA timezone would keep midnight boundaries exact for travelers.
- **Validation Precedence**: When a date already has 4 readings (all 4 slots filled) and a user tries to add another reading on that date, the server and form check the daily limit (`count >= 4`) before the duplicate-slot check so `"You can add only 4 readings per day."` is clearly surfaced.
- **Authentication Transport**: JWTs are stored in `localStorage` and sent via `Authorization: Bearer <token>` for simplicity in a single-page app.

### What I Would Improve With More Time
- Store JWTs in `HttpOnly`, `SameSite=Lax` cookies with CSRF protection instead of `localStorage`.
- Add Redis caching for report aggregations (invalidated on reading create/update/delete) and BullMQ daily reminder jobs for patients with fewer than 4 readings.
- Add a Doctor role with patient assignment, clinical target-range customization per patient, and CSV/PDF export for clinic visits.
- Run end-to-end tests with Playwright against a real PostgreSQL container in CI.

