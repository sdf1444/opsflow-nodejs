# OpsFlow

OpsFlow is an internal request and approval workflow application. Employees submit requests, managers review assigned work, and administrators can inspect and manage the overall workflow.

## Stack

- Frontend: React, TypeScript, Vite, React Query
- API: Node.js 22, Express 5, PostgreSQL
- Authentication: JWT and bcrypt password hashing
- Delivery: Docker Compose and GitHub Actions

The API source is in `backend/app.js`, `backend/db.js`, and `backend/server.js`. The repository and deployment stack use Node.js for the backend.

See [USER_GUIDE.md](USER_GUIDE.md) for instructions for employees, managers, and administrators.

## Run locally with Docker

Create unique local secrets at least 32 characters long:

```bash
export JWT_SIGNING_KEY="$(openssl rand -hex 32)"
export POSTGRES_PASSWORD="$(openssl rand -hex 32)"
docker compose up --build
```

On PowerShell:

```powershell
$env:JWT_SIGNING_KEY = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
$env:POSTGRES_PASSWORD = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
docker compose up --build
```

Open the frontend at <http://localhost:5173>. API health endpoints are <http://localhost:8080/health/live> and <http://localhost:8080/health/ready>; the OpenAPI document is at <http://localhost:8080/swagger/v1/swagger.json>.

In development, an empty database is seeded with these local accounts:

| Role | Email | Password |
|---|---|---|
| Employee | employee@example.com | Password123! |
| Manager | manager@example.com | Password123! |
| Admin | admin@example.com | Password123! |

The API applies an idempotent PostgreSQL schema at startup. Existing OpsFlow tables and records are preserved. For deployments, use a secrets manager, set `DATABASE_URL`, `JWT_SIGNING_KEY`, and `CORS_ALLOWED_ORIGINS`, and leave `SEED_DEVELOPMENT_DATA` disabled.

Stop the stack with `docker compose down`. To remove the local database volume as well, use `docker compose down -v`.

## Run API tests

```bash
cd backend
npm ci
npm run check
npm test
```

The end-to-end suite runs the real Express routes and SQL against PGlite, a PostgreSQL-compatible WASM database. The CI pipeline also checks the frontend, audits dependencies, and builds both container images.
