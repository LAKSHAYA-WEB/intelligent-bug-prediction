from datetime import datetime
from pydantic import BaseModel, Field, HttpUrl

class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    repository_url: HttpUrl

class ProjectResponse(BaseModel):
    id: int
    name: str
    description: str | None
    repository_url: str
    repository_valid: bool
    created_at: datetime | None = None

    class Config:
        from_attributes = True
