from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class MLModel(Base):
    __tablename__ = "ml_models"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    model_name = Column(String(100), nullable=False)
    model_path = Column(String(500), nullable=True)
    accuracy = Column(Float, nullable=True)
    precision_score = Column(Float, nullable=True)
    recall_score = Column(Float, nullable=True)
    f1_score = Column(Float, nullable=True)
    roc_auc = Column(Float, nullable=True)
    confusion_matrix = Column(Text, nullable=True)
    feature_importance = Column(Text, nullable=True)
    training_samples = Column(Integer, nullable=True)
    is_active = Column(Boolean, default=True)
    data_source = Column(String(50), default="real")  # real or demo
    trained_at = Column(DateTime, server_default=func.now())
    
    project = relationship("Project", back_populates="ml_models")
    predictions = relationship("Prediction", back_populates="model", cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), nullable=False)
    model_id = Column(Integer, ForeignKey("ml_models.id", ondelete="SET NULL"), nullable=True)
    defect_probability = Column(Float, nullable=False)
    risk_score = Column(Float, nullable=False)
    risk_category = Column(String(20), nullable=False)  # LOW, MEDIUM, HIGH
    explanation = Column(Text, nullable=True)
    predicted_at = Column(DateTime, server_default=func.now())
    
    project = relationship("Project", back_populates="predictions")
    module = relationship("Module", back_populates="predictions")
    model = relationship("MLModel", back_populates="predictions")
