from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class ExtractedFeature(Base):
    __tablename__ = "extracted_features"
    
    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), unique=True, nullable=False)
    loc = Column(Float, default=0.0)
    cyclomatic_complexity = Column(Float, default=0.0)
    commit_count = Column(Float, default=0.0)
    code_churn = Column(Float, default=0.0)
    contributor_count = Column(Float, default=0.0)
    modification_frequency = Column(Float, default=0.0)
    historical_defect_count = Column(Float, default=0.0)
    defect_density = Column(Float, default=0.0)
    recent_change_activity = Column(Float, default=0.0)
    is_defective = Column(Boolean, nullable=True)
    extracted_at = Column(DateTime, server_default=func.now())
    
    module = relationship("Module", back_populates="extracted_features")
