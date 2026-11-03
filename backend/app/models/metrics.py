from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class CodeMetrics(Base):
    __tablename__ = "code_metrics"
    
    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), unique=True, nullable=False)
    loc = Column(Integer, default=0)
    cyclomatic_complexity = Column(Float, default=0.0)
    commit_count = Column(Integer, default=0)
    contributor_count = Column(Integer, default=0)
    code_churn = Column(Integer, default=0)
    modification_count = Column(Integer, default=0)
    additions = Column(Integer, default=0)
    deletions = Column(Integer, default=0)
    historical_defect_count = Column(Integer, default=0)
    defect_density = Column(Float, default=0.0)
    recent_change_frequency = Column(Float, default=0.0)
    calculated_at = Column(DateTime, server_default=func.now())
    
    module = relationship("Module", back_populates="metrics")
