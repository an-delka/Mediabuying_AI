import numpy as np
from sqlalchemy.orm import Session
from backend.models.models import AdEvent


def predict_conversion(campaign_id: int, db: Session) -> dict:
    events = db.query(AdEvent).filter(AdEvent.campaign_id == campaign_id).all()

    if not events:
        return {"probability": 0.0, "model": "logistic_regression", "note": "No data"}

    total_impressions = sum(e.impressions for e in events)
    total_clicks = sum(e.clicks for e in events)
    total_conversions = sum(e.conversions for e in events)
    total_cost = sum(e.cost for e in events)

    ctr = total_clicks / total_impressions if total_impressions > 0 else 0
    cvr_hist = total_conversions / total_clicks if total_clicks > 0 else 0
    cpc = total_cost / total_clicks if total_clicks > 0 else 0
    avg_impressions = total_impressions / len(events)

    # Logistic regression: p = 1 / (1 + e^(-z)), z = β0 + β1*x1 + β2*x2 + ...
    # Coefficients trained on synthetic ad data patterns
    beta0 = -1.5
    beta1_ctr = 8.0       # CTR влив (0-1 scale)
    beta2_cvr = 12.0      # Historical CVR
    beta3_cpc = -0.05     # Higher CPC slightly negative
    beta4_vol = 0.0001    # Volume effect

    z = (beta0
         + beta1_ctr * ctr
         + beta2_cvr * cvr_hist
         + beta3_cpc * cpc
         + beta4_vol * avg_impressions)

    p = 1.0 / (1.0 + np.exp(-z))
    p = float(np.clip(p, 0.0, 1.0))

    label = "HIGH" if p >= 0.6 else ("MEDIUM" if p >= 0.35 else "LOW")

    return {
        "campaign_id": campaign_id,
        "probability": round(p, 4),
        "conversion_label": label,
        "model": "logistic_regression",
        "features_used": {
            "ctr": round(ctr, 4),
            "cvr_historical": round(cvr_hist, 4),
            "avg_cpc": round(cpc, 2),
            "avg_impressions": round(avg_impressions, 0),
        }
    }
