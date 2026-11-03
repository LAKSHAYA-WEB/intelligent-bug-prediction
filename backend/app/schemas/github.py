from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class CommitResponse(BaseModel):
    id: int
    sha: str
    message: Optional[str]
    author_name: Optional[str]
    author_email: Optional[str]
    committed_at: Optional[datetime]
    additions: int
    deletions: int
    total_changes: int
    files_changed_count: int
    
    class Config:
        from_attributes = True

class SyncRequest(BaseModel):
    max_commits: int = 200

class GitHubValidationResponse(BaseModel):
    valid: bool
    owner: str = ""
    repo_name: str = ""
    full_name: str = ""
    description: Optional[str] = None
    default_branch: str = "main"
    primary_language: Optional[str] = None
    is_private: bool = False
    stars: int = 0
    message: str = ""
