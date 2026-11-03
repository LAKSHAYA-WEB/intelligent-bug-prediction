from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class TestingRecommendation(Base):
    __tablename__ = "testing_recommendations"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), nullable=False)
    priority = Column(String(20), nullable=False)  # HIGH, MEDIUM, LOW
    priority_score = Column(Float, default=0.0)
    recommendation_type = Column(String(50), default="unit_test")
    explanation = Column(Text, nullable=True)
    status = Column(String(50), default="pending")  # pending, in_progress, completed
    testing_order = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    project = relationship("Project", back_populates="testing_recommendations")
    module = relationship("Module", back_populates="testing_recommendations")
    results = relationship("TestingResult", back_populates="recommendation", cascade="all, delete-orphan")

class TestingResult(Base):
    __tablename__ = "testing_results"
    
    id = Column(Integer, primary_key=True, index=True)
    recommendation_id = Column(Integer, ForeignKey("testing_recommendations.id", ondelete="CASCADE"), nullable=False)
    tester_name = Column(String(255), nullable=True)
    result_status = Column(String(50), nullable=False)  # passed, failed, blocked
    defects_found = Column(Integer, default=0)
    notes = Column(Text, nullable=True)
    tested_at = Column(DateTime, server_default=func.now())
    
    recommendation = relationship("TestingRecommendation", back_populates="results")
