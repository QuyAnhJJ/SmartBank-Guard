from __future__ import annotations

import logging
import time
from pathlib import Path
from typing import Dict, List, Union

import joblib
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, Field

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "random_forest.joblib"
MODEL_VERSION = "random-forest-v1"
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

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smartbank-ml")
app = FastAPI(title="SmartBank Guard ML Service", version="0.1.0")


class PredictRequest(BaseModel):
    transactionId: str
    features: Dict[str, Union[float, int, bool]] = Field(default_factory=dict)


class FeatureImportance(BaseModel):
    feature: str
    importance: float


class PredictResponse(BaseModel):
    transactionId: str
    fraudProbability: float
    modelVersion: str
    topFeatures: List[FeatureImportance]


def load_model():
    if MODEL_PATH.exists():
        return joblib.load(MODEL_PATH)
    return None


MODEL = load_model()


def vectorize(features: Dict[str, Union[float, int, bool]]):
    return np.array([[float(features.get(feature, 0)) for feature in FEATURES]])


def fallback_probability(features: Dict[str, Union[float, int, bool]]) -> float:
    score = 0.0
    score += min(float(features.get("amountRatio", 0)) / 20, 0.35)
    score += 0.25 if features.get("isReceiverBlacklisted") else 0
    score += 0.12 if features.get("isReceiverWatchlisted") else 0
    score += 0.1 if features.get("isNewDevice") else 0
    score += min(float(features.get("transactionsLast5Minutes", 0)) / 20, 0.12)
    score += min(float(features.get("receiverRiskScore", 0)) / 500, 0.2)
    return max(0.01, min(score, 0.99))


@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-service", "modelLoaded": MODEL is not None}


@app.get("/model/info")
def model_info():
    return {"modelVersion": MODEL_VERSION if MODEL is not None else "fallback-rules-v1", "features": FEATURES}


@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest):
    started = time.perf_counter()
    if MODEL is not None:
        probability = float(MODEL.predict_proba(vectorize(request.features))[0][1])
        importances = getattr(MODEL, "feature_importances_", np.ones(len(FEATURES)) / len(FEATURES))
    else:
        probability = fallback_probability(request.features)
        importances = np.array([abs(float(request.features.get(feature, 0))) for feature in FEATURES], dtype=float)
        importances = importances / importances.sum() if importances.sum() else np.ones(len(FEATURES)) / len(FEATURES)
    elapsed_ms = int((time.perf_counter() - started) * 1000)
    logger.info("inference transaction=%s probability=%.4f latencyMs=%s", request.transactionId, probability, elapsed_ms)
    top = sorted(zip(FEATURES, importances), key=lambda item: item[1], reverse=True)[:5]
    return PredictResponse(
        transactionId=request.transactionId,
        fraudProbability=probability,
        modelVersion=MODEL_VERSION if MODEL is not None else "fallback-rules-v1",
        topFeatures=[FeatureImportance(feature=name, importance=round(float(value), 4)) for name, value in top],
    )
