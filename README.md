# SmartBank Guard

SmartBank Guard is a runnable MVP that simulates Internet Banking with real-time fraud detection. It includes customer banking flows, a fraud analyst dashboard, NestJS REST/WebSocket backend, Prisma/PostgreSQL persistence, Redis/BullMQ fraud evaluation, FastAPI ML scoring and Docker Compose infrastructure.

This is a banking simulation for demos and education, not a production banking system.

## Stack

- Monorepo: pnpm workspace, Turborepo, TypeScript, ESLint, Prettier
- Frontend: Next.js, React, Tailwind CSS, TanStack Query-ready, React Hook Form-ready, Zod-ready, Recharts, Socket.IO Client, lucide icons
- Backend: NestJS, REST API, Socket.IO Gateway, Prisma ORM, PostgreSQL, Redis/BullMQ worker, Swagger
- ML: Python 3.11, FastAPI, Pydantic, scikit-learn, pandas, joblib

## Folder Structure

```text
apps/customer-web       Customer Internet Banking
apps/fraud-dashboard    Fraud analyst/admin dashboard
apps/backend-api        NestJS API and fraud engine
apps/fraud-worker       BullMQ worker process
apps/ml-service         FastAPI ML scoring service
packages/database       Prisma schema and seed
packages/fraud-rules    JSON rule engine
packages/shared-*       Shared constants, types and utilities
docs                    Architecture, API and demo docs
datasets                Synthetic ML datasets
```

## Demo Accounts

All demo users use `Password123!`.

- `customer1@smartbank.local`
- `customer2@smartbank.local`
- `analyst@smartbank.local`
- `admin@smartbank.local`

Demo OTP is `123456`.

## Local Development

```bash
corepack enable
pnpm install
cp .env.example .env
docker compose up -d postgres redis
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```


Run the whole stack:

```bash
docker compose up --build
```

## ML Workflow

```bash
cd apps/ml-service
python scripts/generate_dataset.py
python scripts/train.py
uvicorn app.main:app --reload --port 8000
```

If no model file exists, `/predict` uses a deterministic fallback predictor so the backend can keep processing transactions. Backend fraud results persist model probability, top features, model version and latency for SOC explainability.

## Real-time Fraud Pipeline

When `FRAUD_ASYNC_ENABLED=true` and `REDIS_URL` is configured, `POST /api/transactions` creates a `PROCESSING` transaction and enqueues a BullMQ `fraud-evaluation` job. `apps/fraud-worker` consumes the job and calls the backend internal endpoint with `FRAUD_WORKER_SECRET`; the backend then evaluates rules, behavior and ML, updates the transaction, creates alerts, emits Socket.IO events and writes audit records.

If Redis or async processing is unavailable, the API falls back to synchronous fraud evaluation so local demos still work.

## Demo Scenarios

- Normal transaction: `1000000201`, `2000000`, known device, expected `APPROVE`.
- OTP transaction: `1000000201`, `20000000`, new device, expected `REQUIRE_OTP`.
- Hold transaction: `1000000202`, `80000000`, new beneficiary/unusual city, expected `HOLD`.
- Block transaction: `1000000999`, `100000000`, blacklisted receiver, expected `BLOCK`.

## Key Endpoints

- `POST /api/auth/login`
- `GET /api/accounts`
- `POST /api/transactions`
- `GET /api/transactions/:id`
- `POST /api/transactions/:id/verify-otp`
- `GET /api/fraud-alerts`
- `POST /api/fraud-alerts/:id/approve`
- `POST /api/fraud-alerts/:id/block`
- `POST /api/fraud-alerts/:id/mark-fraud`
- `POST /api/fraud-alerts/:id/mark-false-positive`
- `GET /api/notifications`
- `GET /api/reports/overview`
- `GET /api/reports/feedback-labels`
- `GET /api/audit-logs`

## Quality Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pytest apps/ml-service/tests
```

## Known Limitations

- Refresh token rotation is modeled in the API surface but clients re-login for demo simplicity.
- Some secondary dashboard pages are compact operational views rather than full CRUD workbenches.
- The checked-in migration placeholder documents the intended Prisma migration path; run `pnpm db:migrate` against PostgreSQL to materialize the migration locally.
