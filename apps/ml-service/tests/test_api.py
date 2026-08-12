from fastapi.testclient import TestClient

from app.main import app


def test_predict_returns_probability():
    client = TestClient(app)
    response = client.post(
        "/predict",
        json={"transactionId": "TXN-001", "features": {"amountRatio": 20, "isNewDevice": 1, "receiverRiskScore": 80}},
    )
    assert response.status_code == 200
    assert 0 <= response.json()["fraudProbability"] <= 1
