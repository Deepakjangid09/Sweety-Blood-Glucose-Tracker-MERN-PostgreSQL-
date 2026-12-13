# Sweety — Blood Glucose Tracker

Sweety is a full-stack web application for recording and reviewing blood glucose readings. It provides authenticated user accounts, reading management, summary reports, and a glucose trend chart.

## Features

- User registration and login
- Password hashing with bcrypt and JWT-based authentication
- Create, view, edit, and delete glucose readings
- Four daily reading slots: Morning (fasting), After breakfast, After lunch, and After dinner
- Reading-value validation (40–600 mg/dL)
- Prevents duplicate slots for the same user and date
- Limits readings to four per day and rejects future dates
- Daily, month-to-date, and previous-month reports
- Highest, lowest, average, and total reading statistics
- Paginated readings list
- Glucose trend chart
- Docker Compose setup

## Tech Stack

- **Frontend:** React, Vite, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Authentication:** JWT, bcrypt
- **Charts:** Recharts
- **Containerization:** Docker, Docker Compose

## Screenshots

### 1. Login

![Sweety login screen]()

### 2. Reports dashboard

![Sweety reports dashboard](screenshots/02-reports-dashboard.png)

### 3. Reading management

![Sweety reading form and readings list](screenshots/03-readings-management.png)

### 4. Glucose trend chart

![Sweety glucose trend chart](screenshots/04-glucose-trend-chart.png)

## Project Structure

```text
sweety/
├── client/                 # React frontend
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       └── utils/
├── server/                 # Express backend
│   └── src/
│       ├── config/
│       ├── db/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       └── utils/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Prerequisites

- [Node.js](https://nodejs.org/) and npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Git

## Run with Docker

1. Clone the repository:

   ```bash
   git clone <YOUR_GITHUB_REPOSITORY_URL>
   cd <YOUR_PROJECT_FOLDER>
   ```

2. Create a local `.env` file using `.env.example` as a reference. Set the PostgreSQL credentials and a strong `JWT_SECRET`. Do not commit `.env` or real credentials.

3. Build and start the services:

   ```bash
   docker compose up --build -d
   ```

4. Check the containers:

   ```bash
   docker compose ps
   ```

5. Open the application:
   - Frontend: `http://localhost:5173`
   - Backend: `http://localhost:5001` (if using the host mapping `5001:5000`)
   - PostgreSQL: `localhost:5433` (if using the host mapping `5433:5432`)

   The host ports above match the local port-conflict changes made during setup. If your `docker-compose.yml` uses different host mappings, use those ports instead. Containers communicate with PostgreSQL over the Docker network using the database service name and its internal port.

6. To stop the application:

   ```bash
   docker compose down
   ```

   This stops and removes containers but keeps the named database volume. Do not add `-v` unless you intentionally want to delete the database volume and its data.

## Environment Variables

Configure the variables listed in `.env.example`. Typical settings include:

| Variable         | Purpose                  |
| ---------------- | ------------------------ |
| `PGUSER`         | PostgreSQL username      |
| `PGPASSWORD`     | PostgreSQL password      |
| `PGDATABASE`     | Database name            |
| `JWT_SECRET`     | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | JWT expiration duration  |

Use your project's `.env.example` as the source of truth for the complete list of supported variables.

## Application Architecture

1. The React client sends requests through the shared API client.
2. The development proxy or Docker web server forwards API requests to the Express server.
3. Express routes handle requests and authentication middleware protects private endpoints.
4. Service modules validate input and execute parameterized SQL queries.
5. PostgreSQL stores user accounts and glucose readings.
6. The API returns JSON responses for the frontend to display.

## Data Protection and Validation

- Passwords are hashed before being stored.
- JWT authentication is used for protected routes.
- Reading operations are scoped to the authenticated user.
- Parameterized SQL queries are used for database operations.
- Application validation and database constraints help protect data integrity.

## Testing

The repository includes frontend and backend tests. Run the test scripts defined in `client/package.json` and `server/package.json`:

```bash
cd server
npm test
```

```bash
cd client
npm test
```

If either package uses a different test script name, follow the scripts listed in that package's `package.json`.

## Future Improvements

- HttpOnly-cookie-based authentication
- Redis caching for frequently requested reports
- Scheduled reminders using a background job queue
- Additional healthcare-provider roles
- End-to-end browser testing
- User-specific timezone support

## Project Purpose

<<<<<<< HEAD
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


