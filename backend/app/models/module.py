from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class Module(Base):
    __tablename__ = "modules"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(1000), nullable=False)
    module_path = Column(String(1000), nullable=False)
    language = Column(String(50), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    project = relationship("Project", back_populates="modules")
    metrics = relationship("CodeMetrics", back_populates="module", uselist=False, cascade="all, delete-orphan")
    extracted_features = relationship("ExtractedFeature", back_populates="module", uselist=False, cascade="all, delete-orphan")
    dependencies_from = relationship("ModuleDependency", foreign_keys="ModuleDependency.source_module_id", back_populates="source_module", cascade="all, delete-orphan")
    dependencies_to = relationship("ModuleDependency", foreign_keys="ModuleDependency.target_module_id", back_populates="target_module")
    testing_recommendations = relationship("TestingRecommendation", back_populates="module", cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="module", cascade="all, delete-orphan")
