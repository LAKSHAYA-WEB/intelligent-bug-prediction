from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import json
from ..database import get_db
from ..models.project import Project
from ..models.user import User
from ..models.module import Module
from ..models.feature import ExtractedFeature
from ..models.ml_model import MLModel, Prediction
from ..schemas.ml import TrainRequest
from ..core.dependencies import get_current_user
from ..services.ml_service import MLService

router = APIRouter(tags=["Machine Learning"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.post("/ml/train/{project_id}")
def train_project_model(
    project_id: int,
    data: TrainRequest = TrainRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    svc = MLService(db, project_id)
    try:
        result = svc.train(algorithm=data.algorithm or "auto")
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/predictions/{project_id}")
def generate_predictions(
    project_id: int,
    body: dict = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    low_thresh = float(body.get("low_threshold", 39.0)) if body else 39.0
    high_thresh = float(body.get("high_threshold", 70.0)) if body else 70.0
    
    svc = MLService(db, project_id)
    try:
        count = svc.predict_all(low_threshold=low_thresh, high_threshold=high_thresh)
        return {"message": f"Bug predictions generated for {count} modules.", "modules_count": count}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/predictions/{project_id}")
def get_predictions(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    preds = db.query(Prediction).filter(Prediction.project_id == project_id)\
        .order_by(Prediction.risk_score.desc()).all()
    
    results = []
    for p in preds:
        results.append({
            "id": p.id,
            "module_id": p.module_id,
            "module_name": p.module.name if p.module else "Unknown",
            "module_path": p.module.module_path if p.module else "Unknown",
            "defect_probability": p.defect_probability,
            "risk_score": p.risk_score,
            "risk_category": p.risk_category,
            "explanation": p.explanation,
            "predicted_at": p.predicted_at.isoformat() if p.predicted_at else None,
        })
    return results

@router.get("/predictions/{project_id}/model-performance")
def get_active_model_performance(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    model = db.query(MLModel).filter(
        MLModel.project_id == project_id,
        MLModel.is_active == True
    ).order_by(MLModel.trained_at.desc()).first()
    
    if not model:
        return {
            "has_model": False,
            "message": "No machine learning model trained yet. Trigger training to evaluate models."
        }
    
    cm = None
    if model.confusion_matrix:
        try:
            cm = json.loads(model.confusion_matrix)
        except Exception:
            pass
            
    fi = None
    if model.feature_importance:
        try:
            fi = json.loads(model.feature_importance)
        except Exception:
            pass
            
    return {
        "has_model": True,
        "model_name": model.model_name,
        "accuracy": model.accuracy,
        "precision_score": model.precision_score,
        "recall_score": model.recall_score,
        "f1_score": model.f1_score,
        "roc_auc": model.roc_auc,
        "confusion_matrix": cm,
        "feature_importance": fi,
        "training_samples": model.training_samples,
        "data_source": model.data_source,
        "trained_at": model.trained_at.isoformat() if model.trained_at else None,
    }

@router.get("/features/{project_id}")
def get_features(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_user_project(project_id, current_user, db)
    features = db.query(ExtractedFeature).join(Module, Module.id == ExtractedFeature.module_id)\
        .filter(Module.project_id == project_id).all()
        
    return [
        {
            "module_id": f.module_id,
            "module_name": f.module.name if f.module else "",
            "module_path": f.module.module_path if f.module else "",
            "loc": f.loc,
            "cyclomatic_complexity": f.cyclomatic_complexity,
            "commit_count": f.commit_count,
            "code_churn": f.code_churn,
            "contributor_count": f.contributor_count,
            "modification_frequency": f.modification_frequency,
            "historical_defect_count": f.historical_defect_count,
            "defect_density": f.defect_density,
            "recent_change_activity": f.recent_change_activity,
            "is_defective": f.is_defective,
            "extracted_at": f.extracted_at.isoformat() if f.extracted_at else None,
        }
        for f in features
    ]

@router.post("/features/{project_id}/extract")
def trigger_feature_extraction(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_user_project(project_id, current_user, db)
    svc = MLService(db, project_id)
    count = svc.extract_features()
    return {"message": f"Features extracted for {count} modules."}
