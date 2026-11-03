from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class TrainRequest(BaseModel):
    algorithm: Optional[str] = "auto"  # auto, random_forest, gradient_boosting, logistic_regression, decision_tree

class PredictionResponse(BaseModel):
    id: int
    module_id: int
    module_name: str
    module_path: str
    defect_probability: float
    risk_score: float
    risk_category: str
    explanation: Optional[str]
    predicted_at: datetime
    
    class Config:
        from_attributes = True

class ModelPerformance(BaseModel):
    model_name: str
    accuracy: Optional[float]
    precision_score: Optional[float]
    recall_score: Optional[float]
    f1_score: Optional[float]
    roc_auc: Optional[float]
    confusion_matrix: Optional[List]
    training_samples: Optional[int]
    data_source: str
    trained_at: datetime
