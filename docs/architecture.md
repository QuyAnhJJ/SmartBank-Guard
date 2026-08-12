# SmartBank Guard Architecture

```mermaid
flowchart LR
  Customer[Customer Web] --> API[NestJS Backend API]
  Analyst[Fraud Dashboard] --> API
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis velocity + BullMQ)]
  Redis --> Worker[Fraud Worker]
  Worker --> API
  API --> ML[FastAPI ML Service]
  API --> WS[Socket.IO Gateway]
  WS --> Analyst
  WS --> Customer
```

```mermaid
sequenceDiagram
  participant C as Customer
  participant A as Backend API
  participant F as Fraud Engine
  participant M as ML Service
  participant D as Database
  C->>A: POST /transactions
  A->>D: Create PROCESSING transaction
  A->>Redis: Enqueue fraud-evaluation job
  Redis->>A: Return PROCESSING transaction
  Worker->>A: POST /transactions/internal/process-fraud/:id
  A->>F: Evaluate
  F->>M: /predict with 500ms timeout
  F-->>A: risk score + decision
  alt APPROVE
    A->>D: Debit sender, credit receiver, ledger entries
  else REQUIRE_OTP
    A->>D: Store hashed OTP
  else HOLD/BLOCK
    A->>D: Create fraud alert
  end
  A->>D: Persist risk result, model prediction, rule evaluations, audit logs
  A->>Analyst: Emit Socket.IO events
```
