from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class RepositoryConnect(BaseModel):
    github_url: str = Field(..., description="GitHub repository URL")
    github_token: Optional[str] = None

class RepositoryValidate(BaseModel):
    github_url: str

class RepositoryResponse(BaseModel):
    id: int
    project_id: int
    github_url: str
    owner: str
    repo_name: str
    full_name: str
    description: Optional[str]
    default_branch: str
    primary_language: Optional[str]
    is_private: bool
    stars: int
    forks: int
    total_commits_collected: int
    last_synced_at: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True
