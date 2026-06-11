from sqlalchemy.orm import Session
from backend.models.models import TrafficSource, AdEvent, AffiliateOffer, Recommendation, FraudAssessment
from backend.services.prediction_service import predict_conversion
from backend.services.fraud_service import assess_fraud
from datetime import datetime


def generate_recommendations(campaign_id: int, db: Session) -> list:
    sources = db.query(TrafficSource).filter(TrafficSource.campaign_id == campaign_id).all()
    offer = db.query(AffiliateOffer).filter(AffiliateOffer.campaign_id == campaign_id).first()
    payout = offer.payout if offer else 10.0

    results = []
    for source in sources:
        events = db.query(AdEvent).filter(AdEvent.source_id == source.source_id).all()
        if not events:
            continue

        total_clicks = sum(e.clicks for e in events)
        total_impressions = sum(e.impressions for e in events)
        total_conversions = sum(e.conversions for e in events)
        total_cost = sum(e.cost for e in events)

        ctr = total_clicks / total_impressions if total_impressions > 0 else 0
        cvr_hist = total_conversions / total_clicks if total_clicks > 0 else 0

        import numpy as np
        z = -1.5 + 8.0 * ctr + 12.0 * cvr_hist
        p = float(1.0 / (1.0 + np.exp(-z)))

        fraud = db.query(FraudAssessment).filter(FraudAssessment.source_id == source.source_id).first()
        F = fraud.risk_score if fraud else 0.0

        # Bid_rec = EV * k * (1 - F), where EV = p * payout
        k = 0.85  # strategy correction coefficient
        EV = p * payout
        bid_rec = EV * k * (1.0 - F)

        # Budget recommendation logic
        roi = ((sum(e.revenue for e in events) - total_cost) / total_cost * 100) if total_cost > 0 else 0
        if p >= 0.6 and F < 0.3:
            budget_action = "INCREASE"
            comment = f"High conversion probability ({p:.0%}) and low fraud risk. Increase budget allocation."
        elif F >= 0.7:
            budget_action = "PAUSE"
            comment = f"High fraud risk ({F:.0%}). Pause this source pending manual review."
        elif roi < -10:
            budget_action = "DECREASE"
            comment = f"Negative ROI ({roi:.1f}%). Reduce spend on this source."
        elif F >= 0.3:
            budget_action = "REDISTRIBUTE"
            comment = f"Medium fraud risk ({F:.0%}). Redistribute budget to safer sources."
        else:
            budget_action = "MAINTAIN"
            comment = f"Source performing acceptably. Maintain current bid."

        # Integral efficiency score S = α·ROI + β·CVR - γ·CPA - δ·F
        cvr = (total_conversions / total_clicks * 100) if total_clicks > 0 else 0
        cpa = (total_cost / total_conversions) if total_conversions > 0 else 999
        alpha, beta, gamma, delta = 0.3, 0.3, 0.2, 0.2
        S = alpha * min(roi/100, 1) + beta * min(cvr/10, 1) - gamma * min(cpa/50, 1) - delta * F

        # Persist
        existing = db.query(Recommendation).filter(
            Recommendation.campaign_id == campaign_id,
            Recommendation.source_id == source.source_id
        ).first()
        if existing:
            existing.recommended_bid = round(bid_rec, 4)
            existing.budget_action = budget_action
            existing.comment = comment
            existing.created_at = datetime.utcnow()
        else:
            rec = Recommendation(
                campaign_id=campaign_id,
                source_id=source.source_id,
                recommended_bid=round(bid_rec, 4),
                budget_action=budget_action,
                comment=comment
            )
            db.add(rec)
        db.commit()

        results.append({
            "source_id": source.source_id,
            "source_name": source.name,
            "platform": source.platform,
            "conversion_probability": round(p, 4),
            "fraud_score": round(F, 4),
            "expected_value": round(EV, 4),
            "recommended_bid": round(bid_rec, 4),
            "budget_action": budget_action,
            "efficiency_score": round(S, 4),
            "comment": comment,
        })

    results.sort(key=lambda x: x["efficiency_score"], reverse=True)
    return results
