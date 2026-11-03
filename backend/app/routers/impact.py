from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import json
from ..database import get_db
from ..models.project import Project
from ..models.dependency import ImpactAnalysis
from ..models.user import User
from ..core.dependencies import get_current_user
from ..services.impact_service import ImpactService

router = APIRouter(prefix="/impact", tags=["Impact Analysis"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.post("/analyze/{project_id}")
def analyze_change_impact(
    project_id: int,
    body: dict = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    svc = ImpactService(db, project_id)
    changed_mod = body.get("changed_module") if body else None
    return svc.analyze(changed_mod)

@router.get("/{project_id}")
def get_impact_history(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    analyses = db.query(ImpactAnalysis).filter(ImpactAnalysis.project_id == project_id)\
        .order_by(ImpactAnalysis.analyzed_at.desc()).all()
    
    results = []
    for a in analyses:
        d_aff = []
        i_aff = []
        try:
            if a.directly_affected:
                d_aff = json.loads(a.directly_affected)
            if a.indirectly_affected:
                i_aff = json.loads(a.indirectly_affected)
        except Exception:
            pass
            
        results.append({
            "id": a.id,
            "changed_module": a.changed_module_path,
            "directly_affected": d_aff,
            "indirectly_affected": i_aff,
            "impact_score": a.impact_score,
            "total_affected": a.total_affected_count,
            "analyzed_at": a.analyzed_at.isoformat() if a.analyzed_at else None,
        })
    return results

@router.get("/dependencies/{project_id}")
def get_graph_data(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    svc = ImpactService(db, project_id)
    return svc.get_dependency_graph()
