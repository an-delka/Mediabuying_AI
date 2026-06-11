from sqlalchemy.orm import Session
from backend.models.models import AdEvent, Campaign


def calculate_metrics(campaign_id: int, db: Session) -> dict:
    events = db.query(AdEvent).filter(AdEvent.campaign_id == campaign_id).all()

    if not events:
        return {"error": "No events found for this campaign"}

    total_impressions = sum(e.impressions for e in events)
    total_clicks = sum(e.clicks for e in events)
    total_cost = sum(e.cost for e in events)
    total_conversions = sum(e.conversions for e in events)
    total_revenue = sum(e.revenue for e in events)

    # Formulas from section 2.2.3
    ctr = (total_clicks / total_impressions * 100) if total_impressions > 0 else 0.0
    cvr = (total_conversions / total_clicks * 100) if total_clicks > 0 else 0.0
    cpc = (total_cost / total_clicks) if total_clicks > 0 else 0.0
    cpa = (total_cost / total_conversions) if total_conversions > 0 else 0.0
    roi = ((total_revenue - total_cost) / total_cost * 100) if total_cost > 0 else 0.0

    return {
        "campaign_id": campaign_id,
        "impressions": total_impressions,
        "clicks": total_clicks,
        "conversions": total_conversions,
        "cost": round(total_cost, 2),
        "revenue": round(total_revenue, 2),
        "ctr": round(ctr, 4),
        "cvr": round(cvr, 4),
        "cpc": round(cpc, 4),
        "cpa": round(cpa, 4),
        "roi": round(roi, 2),
    }


def get_campaign_summary(db: Session) -> list:
    campaigns = db.query(Campaign).all()
    result = []
    for c in campaigns:
        events = db.query(AdEvent).filter(AdEvent.campaign_id == c.campaign_id).all()
        total_cost = sum(e.cost for e in events)
        total_revenue = sum(e.revenue for e in events)
        total_clicks = sum(e.clicks for e in events)
        total_impressions = sum(e.impressions for e in events)
        total_conversions = sum(e.conversions for e in events)
        roi = ((total_revenue - total_cost) / total_cost * 100) if total_cost > 0 else 0.0
        ctr = (total_clicks / total_impressions * 100) if total_impressions > 0 else 0.0
        result.append({
            "campaign_id": c.campaign_id,
            "name": c.name,
            "status": c.status,
            "budget": c.budget,
            "spent": round(total_cost, 2),
            "revenue": round(total_revenue, 2),
            "roi": round(roi, 2),
            "ctr": round(ctr, 4),
            "conversions": total_conversions,
        })
    return result
