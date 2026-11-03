from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey, BigInteger, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..database import Base

class Commit(Base):
    __tablename__ = "commits"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    sha = Column(String(40), nullable=False)
    message = Column(Text, nullable=True)
    author_name = Column(String(255), nullable=True)
    author_email = Column(String(255), nullable=True)
    committed_at = Column(DateTime, nullable=True)
    additions = Column(Integer, default=0)
    deletions = Column(Integer, default=0)
    total_changes = Column(Integer, default=0)
    files_changed_count = Column(Integer, default=0)
    created_at = Column(DateTime, server_default=func.now())
    
    project = relationship("Project", back_populates="commits")
    changed_files = relationship("ChangedFile", back_populates="commit", cascade="all, delete-orphan")
    
    __table_args__ = (
        UniqueConstraint('project_id', 'sha', name='uq_project_commit'),
    )

class ChangedFile(Base):
    __tablename__ = "changed_files"
    
    id = Column(Integer, primary_key=True, index=True)
    commit_id = Column(Integer, ForeignKey("commits.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(1000), nullable=False)
    status = Column(String(50), nullable=True)  # added, modified, deleted, renamed
    additions = Column(Integer, default=0)
    deletions = Column(Integer, default=0)
    changes = Column(Integer, default=0)
    previous_filename = Column(String(1000), nullable=True)
    
    commit = relationship("Commit", back_populates="changed_files")
