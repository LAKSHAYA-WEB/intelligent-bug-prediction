from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class TestingRecommendationResponse(BaseModel):
    id: int
    module_id: int
    module_name: str
    module_path: str
    priority: str
    priority_score: float
    recommendation_type: str
    explanation: Optional[str]
    status: str
    testing_order: int
    
    class Config:
        from_attributes = True

class TestingResultCreate(BaseModel):
    recommendation_id: int
    tester_name: Optional[str] = None
    result_status: str
    defects_found: int = 0
    notes: Optional[str] = None

class TestingStatusUpdate(BaseModel):
    status: str
