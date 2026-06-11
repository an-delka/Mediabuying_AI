from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from backend.database import get_db
from backend.models.models import Campaign, AffiliateOffer, TrafficSource, AdEvent
from backend.services.metrics_service import calculate_metrics, get_campaign_summary
from backend.services.prediction_service import predict_conversion
from backend.services.fraud_service import assess_all_sources
from backend.services.recommendation_service import generate_recommendations

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])


class CampaignCreate(BaseModel):
    name: str
    budget: float
    status: str = "ACTIVE"
    start_date: str = "2026-01-01"
    end_date: str = "2026-12-31"
    user_id: int = 1


class OfferCreate(BaseModel):
    name: str
    payment_model: str = "CPA"
    payout: float
    target_action: str = "registration"


class SourceCreate(BaseModel):
    name: str
    platform: str
    channel: str
    traffic_type: str = "DISPLAY"


class EventCreate(BaseModel):
    source_id: Optional[int] = None
    impressions: int
    clicks: int
    conversions: int
    cost: float
    revenue: float


@router.get("")
def list_campaigns(db: Session = Depends(get_db)):
    return get_campaign_summary(db)


@router.post("")
def create_campaign(data: CampaignCreate, db: Session = Depends(get_db)):
    camp = Campaign(**data.model_dump())
    db.add(camp)
    db.commit()
    db.refresh(camp)
    return camp


@router.get("/{campaign_id}")
def get_campaign(campaign_id: int, db: Session = Depends(get_db)):
    camp = db.query(Campaign).filter(Campaign.campaign_id == campaign_id).first()
    if not camp:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return camp


@router.delete("/{campaign_id}")
def delete_campaign(campaign_id: int, db: Session = Depends(get_db)):
    camp = db.query(Campaign).filter(Campaign.campaign_id == campaign_id).first()
    if not camp:
        raise HTTPException(status_code=404, detail="Campaign not found")
    db.delete(camp)
    db.commit()
    return {"message": "Deleted"}


@router.get("/{campaign_id}/metrics")
def campaign_metrics(campaign_id: int, db: Session = Depends(get_db)):
    return calculate_metrics(campaign_id, db)


@router.get("/{campaign_id}/predict")
def campaign_predict(campaign_id: int, db: Session = Depends(get_db)):
    return predict_conversion(campaign_id, db)


@router.get("/{campaign_id}/fraud")
def campaign_fraud(campaign_id: int, db: Session = Depends(get_db)):
    return assess_all_sources(campaign_id, db)


@router.get("/{campaign_id}/recommendations")
def campaign_recommendations(campaign_id: int, db: Session = Depends(get_db)):
    return generate_recommendations(campaign_id, db)


@router.post("/{campaign_id}/offers")
def add_offer(campaign_id: int, data: OfferCreate, db: Session = Depends(get_db)):
    offer = AffiliateOffer(campaign_id=campaign_id, **data.model_dump())
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer


@router.get("/{campaign_id}/offers")
def list_offers(campaign_id: int, db: Session = Depends(get_db)):
    return db.query(AffiliateOffer).filter(AffiliateOffer.campaign_id == campaign_id).all()


@router.post("/{campaign_id}/sources")
def add_source(campaign_id: int, data: SourceCreate, db: Session = Depends(get_db)):
    src = TrafficSource(campaign_id=campaign_id, **data.model_dump())
    db.add(src)
    db.commit()
    db.refresh(src)
    return src


@router.get("/{campaign_id}/sources")
def list_sources(campaign_id: int, db: Session = Depends(get_db)):
    return db.query(TrafficSource).filter(TrafficSource.campaign_id == campaign_id).all()


@router.post("/{campaign_id}/events")
def add_event(campaign_id: int, data: EventCreate, db: Session = Depends(get_db)):
    event = AdEvent(campaign_id=campaign_id, event_type="aggregate", **data.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("/{campaign_id}/events")
def list_events(campaign_id: int, db: Session = Depends(get_db)):
    events = db.query(AdEvent).filter(AdEvent.campaign_id == campaign_id).all()
    return [
        {
            "event_id": e.event_id,
            "source_id": e.source_id,
            "impressions": e.impressions,
            "clicks": e.clicks,
            "conversions": e.conversions,
            "cost": e.cost,
            "revenue": e.revenue,
        }
        for e in events
    ]
