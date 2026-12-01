# Momentum — Task Management System

A full-stack task management application with a React + Vite frontend, FastAPI REST API, SQLAlchemy ORM, and PostgreSQL. Users register and sign in with JWT authentication; each user can manage only their own tasks.

## Features

- Responsive registration and login pages, protected dashboard, and task CRUD.
- Task status, priority, due date, text search, and status/priority filters.
- Dashboard counts for total, to-do, in-progress, completed, and overdue tasks.
- Password hashing, request validation, per-user authorization, and clear HTTP errors.
- Swagger UI at `/docs`, database health check at `/health`, and Prometheus metrics at `/metrics`.
- Pytest coverage for authentication, CRUD, validation, owner isolation, health, and metrics.

## Requirements

- Python 3.10+
- Node.js 20+
- PostgreSQL 14+ (running locally or remotely)

## Configure PostgreSQL

Create a database and user (or use an existing PostgreSQL instance):

```sql
CREATE USER taskapp WITH PASSWORD 'choose-a-local-password';
CREATE DATABASE taskapp OWNER taskapp;
```

Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `SECRET_KEY`, and `CORS_ORIGINS` for your environment. Generate a strong signing key rather than reusing the example placeholder. Keep `.env` files private; they are ignored by Git.

The root `.env.example` lists the backend and frontend variables together. The frontend template can be copied to `frontend/.env.local`; update `VITE_API_URL` if the API is hosted somewhere other than `http://localhost:8000/api`.

## Start the backend

In PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env and provide your PostgreSQL connection and a strong SECRET_KEY.
uvicorn app.main:app --reload
```

The API listens on `http://localhost:8000`. Open `http://localhost:8000/docs` for interactive API documentation. The application creates the `users` and `tasks` tables on startup; PostgreSQL persists registered users and tasks.

## Start the frontend

In a second PowerShell window:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:5173`. If the backend URL changes, update `VITE_API_URL` in `frontend/.env.local` and restart Vite.

## Run tests and build

Backend tests include SQLite-backed API tests and a disposable PostgreSQL integration test. The complete pytest suite requires Docker for the PostgreSQL test; run `-m "not postgres"` to run only the SQLite-backed tests.

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pytest -q
```

Pytest generates the HTML coverage report at `backend/coverage_html/index.html` and Cobertura XML at `backend/coverage.xml`. The suite enforces a 90% coverage minimum.

The React SPA uses Playwright for browser-level testing. Install the browser once, then run the E2E suite; its config starts isolated API and Vite servers automatically:

```powershell
cd frontend
npm install
npx playwright install chromium
npm run test:e2e
```

The HTML browser-test report is written to `frontend/playwright-report/index.html`. Build the frontend separately with:

```powershell
npm run build
```

See [runtime-validation-report.md](./runtime-validation-report.md) for the actual test run results.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Exchange form credentials for a JWT |
| `GET` | `/api/auth/me` | Read the authenticated user |
| `GET` | `/api/tasks` | List tasks; supports `q`, `status`, and `priority` filters |
| `POST` | `/api/tasks` | Create a task |
| `GET` | `/api/tasks/stats` | Read dashboard statistics |
| `GET` | `/api/tasks/{id}` | Read one owned task |
| `PATCH` | `/api/tasks/{id}` | Update an owned task |
| `DELETE` | `/api/tasks/{id}` | Delete an owned task |
| `GET` | `/health` | Check API and database connectivity |
| `GET` | `/metrics` | Export Prometheus metrics |

Task status values are `todo`, `in_progress`, and `done`; priority values are `low`, `medium`, and `high`. The API returns `404` when a task does not exist or is owned by another user.