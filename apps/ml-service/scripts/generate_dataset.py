from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd

FEATURES = [
    "amountMinor",
    "amountRatio",
    "transactionsLast5Minutes",
    "isNewDevice",
    "isNewBeneficiary",
    "isReceiverBlacklisted",
    "isReceiverWatchlisted",
    "receiverRiskScore",
    "isUnusualTime",
    "distanceFromLastLocationKm",
    "failedLoginCountLast1Hour",
    "accountAgeDays",
]


def main():
    rng = np.random.default_rng(42)
    rows = []
    for _ in range(5000):
        amount_ratio = rng.gamma(2, 1.5)
        receiver_risk = int(rng.choice([0, 20, 60, 85, 100], p=[0.74, 0.08, 0.08, 0.06, 0.04]))
        row = {
            "amountMinor": int(rng.integers(100_000, 150_000_000)),
            "amountRatio": round(float(amount_ratio), 2),
            "transactionsLast5Minutes": int(rng.poisson(1.2)),
            "isNewDevice": int(rng.random() < 0.18),
            "isNewBeneficiary": int(rng.random() < 0.22),
            "isReceiverBlacklisted": int(receiver_risk == 100),
            "isReceiverWatchlisted": int(receiver_risk in [60, 85]),
            "receiverRiskScore": receiver_risk,
            "isUnusualTime": int(rng.random() < 0.12),
            "distanceFromLastLocationKm": int(rng.gamma(2, 90)),
            "failedLoginCountLast1Hour": int(rng.poisson(0.4)),
            "accountAgeDays": int(rng.integers(2, 2500)),
        }
        risk = (
            row["amountRatio"] * 0.08
            + row["transactionsLast5Minutes"] * 0.07
            + row["isNewDevice"] * 0.35
            + row["isNewBeneficiary"] * 0.2
            + row["isReceiverBlacklisted"] * 1.2
            + row["isReceiverWatchlisted"] * 0.45
            + row["receiverRiskScore"] / 130
            + row["isUnusualTime"] * 0.18
            + row["failedLoginCountLast1Hour"] * 0.1
        )
        row["label"] = int(risk > 1.2 or rng.random() < 0.015)
        rows.append(row)
    out = Path(__file__).resolve().parents[3] / "datasets" / "generated" / "transactions.csv"
    out.parent.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(rows)[FEATURES + ["label"]].to_csv(out, index=False)
    print(out)


if __name__ == "__main__":
    main()
