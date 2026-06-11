"""Seed the database with demo data so the app is ready to test immediately."""
import random
from sqlalchemy.orm import Session
from backend.models.models import User, Campaign, AffiliateOffer, TrafficSource, AdEvent


def seed_demo_data(db: Session):
    if db.query(User).count() > 0:
        return  # already seeded

    user = User(name="Андрій Хлипавка", role="mediabayer", email="andrii@mediabuying.ua")
    db.add(user)
    db.flush()

    campaigns_data = [
        {"name": "iGaming CPA UA Q2 2026", "budget": 5000, "status": "ACTIVE"},
        {"name": "E-commerce Google Search", "budget": 3000, "status": "ACTIVE"},
        {"name": "Finance Leads META", "budget": 2000, "status": "PAUSED"},
    ]

    for cd in campaigns_data:
        camp = Campaign(
            user_id=user.user_id,
            name=cd["name"],
            budget=cd["budget"],
            status=cd["status"],
            start_date="2026-04-01",
            end_date="2026-06-30"
        )
        db.add(camp)
        db.flush()

        offer = AffiliateOffer(
            campaign_id=camp.campaign_id,
            name=f"Offer for {cd['name']}",
            payment_model="CPA",
            payout=random.uniform(8, 25),
            target_action="registration"
        )
        db.add(offer)

        sources_data = [
            {"name": "Google Display", "platform": "Google Ads", "channel": "display", "traffic_type": "DISPLAY"},
            {"name": "Facebook Feed", "platform": "Meta Ads", "channel": "social", "traffic_type": "SOCIAL"},
            {"name": "Native Taboola", "platform": "Taboola", "channel": "native", "traffic_type": "NATIVE"},
            {"name": "Push TrafficStars", "platform": "TrafficStars", "channel": "push", "traffic_type": "PUSH"},
        ]

        for sd in sources_data:
            src = TrafficSource(
                campaign_id=camp.campaign_id,
                name=sd["name"],
                platform=sd["platform"],
                channel=sd["channel"],
                traffic_type=sd["traffic_type"]
            )
            db.add(src)
            db.flush()

            # Simulate different traffic quality profiles
            is_fraud_source = sd["name"] == "Push TrafficStars" and cd["name"] == "iGaming CPA UA Q2 2026"

            for day in range(1, 8):
                if is_fraud_source:
                    impressions = random.randint(8000, 15000)
                    clicks = int(impressions * random.uniform(0.45, 0.60))  # abnormal CTR
                    conversions = random.randint(0, 1)
                    cost = clicks * 0.12
                    revenue = conversions * 15.0
                else:
                    impressions = random.randint(3000, 10000)
                    clicks = int(impressions * random.uniform(0.02, 0.08))
                    conversions = int(clicks * random.uniform(0.01, 0.05))
                    cost = clicks * random.uniform(0.15, 0.80)
                    revenue = conversions * random.uniform(10, 20)

                event = AdEvent(
                    campaign_id=camp.campaign_id,
                    source_id=src.source_id,
                    event_type="aggregate",
                    impressions=impressions,
                    clicks=clicks,
                    conversions=conversions,
                    cost=round(cost, 2),
                    revenue=round(revenue, 2)
                )
                db.add(event)

    db.commit()
