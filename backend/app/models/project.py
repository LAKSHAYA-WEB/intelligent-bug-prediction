from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, ForeignKey, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base
import enum

class ProjectStatus(str, enum.Enum):
    CREATED = "created"
    CONNECTED = "connected"
    ANALYZING = "analyzing"
    ANALYZED = "analyzed"
    ERROR = "error"

class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), default=ProjectStatus.CREATED)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    owner = relationship("User", back_populates="projects")
    repository = relationship("Repository", back_populates="project", uselist=False, cascade="all, delete-orphan")
    commits = relationship("Commit", back_populates="project", cascade="all, delete-orphan")
    modules = relationship("Module", back_populates="project", cascade="all, delete-orphan")
    historical_bugs = relationship("HistoricalBug", back_populates="project", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="project", cascade="all, delete-orphan")
    ml_models = relationship("MLModel", back_populates="project", cascade="all, delete-orphan")
    impact_analyses = relationship("ImpactAnalysis", back_populates="project", cascade="all, delete-orphan")
    testing_recommendations = relationship("TestingRecommendation", back_populates="project", cascade="all, delete-orphan")
