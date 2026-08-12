# Fraud Engine

The engine enriches a transaction, evaluates JSON conditions without `eval`, computes behavior anomalies, calls ML with a 500 ms timeout, then combines scores:

```text
finalRiskScore = ruleScore * 0.4 + behaviorScore * 0.3 + mlScore * 0.3
```

Decisions: 0-29 approve, 30-59 OTP, 60-79 hold, 80-100 block. Blacklist and block-action rules override the score.

## Async Processing

With `FRAUD_ASYNC_ENABLED=true`, transaction creation enqueues a BullMQ `fraud-evaluation` job. The fraud worker calls the backend internal endpoint using `FRAUD_WORKER_SECRET`; the backend finalizes the same decision path used by synchronous fallback.

## Explainability and Feedback

Each evaluation stores:

- rule, behavior, ML and final risk scores
- triggered rules and human-readable reasons
- model version, fraud probability, top features and latency
- individual rule evaluation rows for audit/debugging

Analyst actions `mark-fraud` and `mark-false-positive` write labeled audit metadata. `GET /api/reports/feedback-labels` exposes those labels for retraining and model monitoring workflows.
