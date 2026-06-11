from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from backend.database import Base
import enum


class RiskLevel(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class User(Base):
    __tablename__ = "users"
    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    role = Column(String(20), default="mediabayer")
    email = Column(String(100), unique=True, nullable=False)
    campaigns = relationship("Campaign", back_populates="owner")


class Campaign(Base):
    __tablename__ = "campaigns"
    campaign_id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id"))
    name = Column(String(200))
    budget = Column(Float)
    status = Column(String(20), default="ACTIVE")
    start_date = Column(String(20))
    end_date = Column(String(20))
    owner = relationship("User", back_populates="campaigns")
    offers = relationship("AffiliateOffer", back_populates="campaign")
    traffic_sources = relationship("TrafficSource", back_populates="campaign")
    ad_events = relationship("AdEvent", back_populates="campaign")


class AffiliateOffer(Base):
    __tablename__ = "affiliate_offers"
    offer_id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.campaign_id"))
    name = Column(String(200))
    payment_model = Column(String(10))  # CPC, CPM, CPA, CPL
    payout = Column(Float)
    target_action = Column(String(100))
    campaign = relationship("Campaign", back_populates="offers")


class TrafficSource(Base):
    __tablename__ = "traffic_sources"
    source_id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.campaign_id"))
    name = Column(String(200))
    platform = Column(String(100))
    channel = Column(String(50))
    traffic_type = Column(String(20))  # DISPLAY, SEARCH, SOCIAL, NATIVE
    campaign = relationship("Campaign", back_populates="traffic_sources")
    ad_events = relationship("AdEvent", back_populates="source")
    fraud_assessments = relationship("FraudAssessment", back_populates="source")


class AdEvent(Base):
    __tablename__ = "ad_events"
    event_id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.campaign_id"))
    source_id = Column(Integer, ForeignKey("traffic_sources.source_id"), nullable=True)
    event_type = Column(String(20))
    timestamp = Column(DateTime, server_default=func.now())
    impressions = Column(Integer, default=0)
    clicks = Column(Integer, default=0)
    cost = Column(Float, default=0.0)
    conversions = Column(Integer, default=0)
    revenue = Column(Float, default=0.0)
    campaign = relationship("Campaign", back_populates="ad_events")
    source = relationship("TrafficSource", back_populates="ad_events")


class FraudAssessment(Base):
    __tablename__ = "fraud_assessments"
    assessment_id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("traffic_sources.source_id"))
    risk_score = Column(Float)
    risk_level = Column(String(10))
    reason = Column(Text)
    created_at = Column(DateTime, server_default=func.now())
    source = relationship("TrafficSource", back_populates="fraud_assessments")


class Recommendation(Base):
    __tablename__ = "recommendations"
    recommendation_id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.campaign_id"))
    source_id = Column(Integer, ForeignKey("traffic_sources.source_id"), nullable=True)
    recommended_bid = Column(Float)
    budget_action = Column(String(20))
    comment = Column(Text)
    created_at = Column(DateTime, server_default=func.now())
