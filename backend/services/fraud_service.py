from sqlalchemy.orm import Session
from backend.models.models import AdEvent, TrafficSource, FraudAssessment
from datetime import datetime


def assess_fraud(source_id: int, db: Session) -> dict:
    source = db.query(TrafficSource).filter(TrafficSource.source_id == source_id).first()
    if not source:
        return {"error": "Traffic source not found"}

    events = db.query(AdEvent).filter(AdEvent.source_id == source_id).all()
    if not events:
        return {
            "source_id": source_id,
            "risk_score": 0.0,
            "risk_level": "LOW",
            "reason": "No events to analyze"
        }

    total_clicks = sum(e.clicks for e in events)
    total_impressions = sum(e.impressions for e in events)
    total_conversions = sum(e.conversions for e in events)
    total_cost = sum(e.cost for e in events)

    ctr = total_clicks / total_impressions if total_impressions > 0 else 0
    cvr = total_conversions / total_clicks if total_clicks > 0 else 0

    # Fraud indicators (a1..a4) — formula F = Σωᵢaᵢ from section 2.2.3
    reasons = []

    # a1: Abnormally high CTR (> 40%)
    a1 = 1.0 if ctr > 0.40 else (ctr / 0.40 if ctr > 0.15 else 0.0)
    if ctr > 0.40:
        reasons.append(f"Abnormally high CTR: {ctr*100:.1f}%")

    # a2: Very low CVR despite clicks (< 0.1%)
    a2 = 1.0 if (total_clicks > 50 and cvr < 0.001) else 0.0
    if a2:
        reasons.append(f"Low CVR with high clicks: {cvr*100:.3f}%")

    # a3: Repeated events (many events but identical low cost per click)
    costs = [e.cost for e in events if e.clicks > 0]
    cpc_vals = [e.cost / e.clicks for e in events if e.clicks > 0]
    a3 = 0.0
    if len(cpc_vals) > 2:
        variance = max(cpc_vals) - min(cpc_vals)
        if variance < 0.001:
            a3 = 0.8
            reasons.append("Suspiciously uniform CPC across events")

    # a4: High cost with zero conversions
    a4 = 1.0 if (total_cost > 50 and total_conversions == 0) else 0.0
    if a4:
        reasons.append(f"High spend (${total_cost:.2f}) with zero conversions")

    # Weights: ω = [0.35, 0.25, 0.25, 0.15]
    w = [0.35, 0.25, 0.25, 0.15]
    F = w[0]*a1 + w[1]*a2 + w[2]*a3 + w[3]*a4
    F = min(F, 1.0)

    risk_level = "HIGH" if F >= 0.7 else ("MEDIUM" if F >= 0.3 else "LOW")
    reason_text = "; ".join(reasons) if reasons else "No suspicious patterns detected"

    # Persist to DB
    existing = db.query(FraudAssessment).filter(FraudAssessment.source_id == source_id).first()
    if existing:
        existing.risk_score = F
        existing.risk_level = risk_level
        existing.reason = reason_text
        existing.created_at = datetime.utcnow()
    else:
        assessment = FraudAssessment(
            source_id=source_id,
            risk_score=F,
            risk_level=risk_level,
            reason=reason_text
        )
        db.add(assessment)
    db.commit()

    return {
        "source_id": source_id,
        "source_name": source.name,
        "risk_score": round(F, 4),
        "risk_level": risk_level,
        "indicators": {"a1_ctr": round(a1, 3), "a2_cvr": round(a2, 3), "a3_uniformity": round(a3, 3), "a4_zero_conv": round(a4, 3)},
        "reason": reason_text,
    }


def assess_all_sources(campaign_id: int, db: Session) -> list:
    sources = db.query(TrafficSource).filter(TrafficSource.campaign_id == campaign_id).all()
    return [assess_fraud(s.source_id, db) for s in sources]
