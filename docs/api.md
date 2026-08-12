# API

Swagger is available at `http://localhost:4000/api/docs`.

Main routes:

- `POST /api/auth/login`
- `GET /api/accounts`
- `POST /api/transactions`
- `POST /api/transactions/internal/process-fraud/:id` internal worker endpoint, requires `x-fraud-worker-secret`
- `POST /api/transactions/:id/verify-otp`
- `GET /api/fraud-alerts`
- `POST /api/fraud-alerts/:id/approve`
- `POST /api/fraud-alerts/:id/block`
- `POST /api/fraud-alerts/:id/mark-fraud`
- `POST /api/fraud-alerts/:id/mark-false-positive`
- `GET /api/fraud/results/:transactionId`
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `GET /api/reports/overview`
- `GET /api/reports/feedback-labels`
- `GET /api/audit-logs`
