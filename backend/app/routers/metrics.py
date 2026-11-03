from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.project import Project
from ..models.module import Module
from ..models.metrics import CodeMetrics
from ..models.user import User
from ..core.dependencies import get_current_user
from ..services.metrics_service import MetricsService

router = APIRouter(tags=["Metrics"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.get("/metrics/{project_id}")
def get_project_metrics(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_user_project(project_id, current_user, db)
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    
    results = []
    for mod in modules:
        m = mod.metrics
        results.append({
            "module_id": mod.id,
            "module_name": mod.name,
            "module_path": mod.module_path,
            "language": mod.language,
            "loc": m.loc if m else 0,
            "cyclomatic_complexity": m.cyclomatic_complexity if m else 1.0,
            "commit_count": m.commit_count if m else 0,
            "contributor_count": m.contributor_count if m else 0,
            "code_churn": m.code_churn if m else 0,
            "modification_count": m.modification_count if m else 0,
            "historical_defect_count": m.historical_defect_count if m else 0,
            "defect_density": m.defect_density if m else 0.0,
            "recent_change_frequency": m.recent_change_frequency if m else 0.0,
            "calculated_at": m.calculated_at.isoformat() if m and m.calculated_at else None,
        })
    return results

@router.post("/metrics/{project_id}/calculate")
def recalculate_metrics(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_user_project(project_id, current_user, db)
    svc = MetricsService(db, project_id)
    count = svc.calculate_all()
    return {"message": f"Metrics successfully computed for {count} modules."}

@router.get("/modules/{project_id}")
def get_project_modules(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_user_project(project_id, current_user, db)
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    return [
        {
            "id": m.id,
            "name": m.name,
            "module_path": m.module_path,
            "language": m.language,
            "created_at": m.created_at.isoformat() if m.created_at else None
        }
        for m in modules
    ]
