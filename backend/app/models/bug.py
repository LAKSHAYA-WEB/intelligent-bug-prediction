from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class HistoricalBug(Base):
    __tablename__ = "historical_bugs"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    github_issue_id = Column(Integer, nullable=True)
    issue_number = Column(Integer, nullable=True)
    title = Column(String(1000), nullable=False)
    description = Column(Text, nullable=True)
    labels = Column(Text, nullable=True)
    state = Column(String(50), nullable=True)
    created_at_github = Column(DateTime, nullable=True)
    closed_at_github = Column(DateTime, nullable=True)
    source = Column(String(50), default="github")  # github or csv
    created_at = Column(DateTime, server_default=func.now())
    
    project = relationship("Project", back_populates="historical_bugs")
    module_defects = relationship("ModuleDefect", back_populates="bug", cascade="all, delete-orphan")

class ModuleDefect(Base):
    __tablename__ = "module_defects"
    
    id = Column(Integer, primary_key=True, index=True)
    bug_id = Column(Integer, ForeignKey("historical_bugs.id", ondelete="CASCADE"), nullable=False)
    module_path = Column(String(1000), nullable=False)
    is_confirmed = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())
    
    bug = relationship("HistoricalBug", back_populates="module_defects")
