from __future__ import annotations

from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report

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
    root = Path(__file__).resolve().parents[3]
    dataset = root / "datasets" / "generated" / "transactions.csv"
    if not dataset.exists():
        raise SystemExit("Run scripts/generate_dataset.py first")
    df = pd.read_csv(dataset)
    train_x, test_x, train_y, test_y = train_test_split(df[FEATURES], df["label"], test_size=0.2, random_state=42, stratify=df["label"])
    model = RandomForestClassifier(n_estimators=120, max_depth=8, class_weight="balanced", random_state=42)
    model.fit(train_x, train_y)
    print(classification_report(test_y, model.predict(test_x)))
    out = Path(__file__).resolve().parents[1] / "models" / "random_forest.joblib"
    out.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, out)
    print(out)


if __name__ == "__main__":
    main()
