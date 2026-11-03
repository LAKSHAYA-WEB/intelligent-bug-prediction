from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class ModuleDependency(Base):
    __tablename__ = "module_dependencies"
    
    id = Column(Integer, primary_key=True, index=True)
    source_module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), nullable=False)
    target_module_id = Column(Integer, ForeignKey("modules.id", ondelete="CASCADE"), nullable=False)
    dependency_type = Column(String(50), default="import")
    created_at = Column(DateTime, server_default=func.now())
    
    source_module = relationship("Module", foreign_keys=[source_module_id], back_populates="dependencies_from")
    target_module = relationship("Module", foreign_keys=[target_module_id], back_populates="dependencies_to")

class ImpactAnalysis(Base):
    __tablename__ = "impact_analyses"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    changed_module_path = Column(String(1000), nullable=False)
    directly_affected = Column(Text, nullable=True)
    indirectly_affected = Column(Text, nullable=True)
    impact_score = Column(Float, default=0.0)
    total_affected_count = Column(Integer, default=0)
    analyzed_at = Column(DateTime, server_default=func.now())
    
    project = relationship("Project", back_populates="impact_analyses")
