from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database import get_db
from ..models.project import Project
from ..models.repository import Repository
from ..models.commit import Commit
from ..models.module import Module
from ..models.metrics import CodeMetrics
from ..models.ml_model import Prediction
from ..models.bug import HistoricalBug
from ..models.testing import TestingRecommendation
from ..models.user import User
from ..core.dependencies import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/overview")
def get_system_overview(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user_projects = db.query(Project).filter(Project.owner_id == current_user.id).all()
    project_ids = [p.id for p in user_projects]
    
    if not project_ids:
        return {
            "total_projects": 0,
            "connected_repos": 0,
            "total_commits": 0,
            "total_modules": 0,
            "total_bugs": 0,
            "total_predictions": 0,
            "risk_distribution": {"high": 0, "medium": 0, "low": 0},
            "recent_projects": []
        }
        
    connected_repos = db.query(Repository).filter(Repository.project_id.in_(project_ids)).count()
    total_commits = db.query(Commit).filter(Commit.project_id.in_(project_ids)).count()
    total_modules = db.query(Module).filter(Module.project_id.in_(project_ids)).count()
    total_bugs = db.query(HistoricalBug).filter(HistoricalBug.project_id.in_(project_ids)).count()
    
    predictions = db.query(Prediction).filter(Prediction.project_id.in_(project_ids)).all()
    high_count = sum(1 for p in predictions if p.risk_category == "HIGH")
    med_count = sum(1 for p in predictions if p.risk_category == "MEDIUM")
    low_count = sum(1 for p in predictions if p.risk_category == "LOW")
    
    return {
        "total_projects": len(user_projects),
        "connected_repos": connected_repos,
        "total_commits": total_commits,
        "total_modules": total_modules,
        "total_bugs": total_bugs,
        "total_predictions": len(predictions),
        "risk_distribution": {
            "high": high_count,
            "medium": med_count,
            "low": low_count,
        },
        "recent_projects": [
            {
                "id": p.id,
                "name": p.name,
                "status": p.status,
                "created_at": p.created_at.isoformat() if p.created_at else None
            }
            for p in user_projects[:5]
        ]
    }

@router.get("/{project_id}")
def get_project_dashboard(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
        
    repo = db.query(Repository).filter(Repository.project_id == project_id).first()
    commits = db.query(Commit).filter(Commit.project_id == project_id).order_by(
        Commit.committed_at.isnot(None).desc(),
        Commit.committed_at.desc(),
    ).all()
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    bugs = db.query(HistoricalBug).filter(HistoricalBug.project_id == project_id).all()
    predictions = db.query(Prediction).filter(Prediction.project_id == project_id).order_by(Prediction.risk_score.desc()).all()
    recommendations = db.query(TestingRecommendation).filter(TestingRecommendation.project_id == project_id).order_by(TestingRecommendation.testing_order.asc()).all()
    
    high_risk = [p for p in predictions if p.risk_category == "HIGH"]
    med_risk = [p for p in predictions if p.risk_category == "MEDIUM"]
    low_risk = [p for p in predictions if p.risk_category == "LOW"]
    
    # Metrics aggregation
    metrics_list = []
    for m in modules:
        met = m.metrics
        if met:
            metrics_list.append({
                "module": m.name,
                "loc": met.loc,
                "complexity": met.cyclomatic_complexity,
                "churn": met.code_churn,
                "commits": met.commit_count,
            })
            
    # Testing status summary
    pending_tests = sum(1 for r in recommendations if r.status == "pending")
    completed_tests = sum(1 for r in recommendations if r.status == "completed")
    in_progress_tests = sum(1 for r in recommendations if r.status == "in_progress")
    
    return {
        "project": {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "status": project.status,
            "created_at": project.created_at.isoformat() if project.created_at else None,
        },
        "repository": {
            "github_url": repo.github_url if repo else None,
            "full_name": repo.full_name if repo else None,
            "primary_language": repo.primary_language if repo else None,
            "stars": repo.stars if repo else 0,
            "default_branch": repo.default_branch if repo else "main",
            "last_synced_at": repo.last_synced_at.isoformat() if repo and repo.last_synced_at else None,
        } if repo else None,
        "stats": {
            "total_commits": len(commits),
            "total_modules": len(modules),
            "total_bugs": len(bugs),
            "total_predictions": len(predictions),
            "high_risk_count": len(high_risk),
            "medium_risk_count": len(med_risk),
            "low_risk_count": len(low_risk),
        },
        "risk_distribution": [
            {"name": "High Risk", "value": len(high_risk), "color": "#ef4444"},
            {"name": "Medium Risk", "value": len(med_risk), "color": "#f59e0b"},
            {"name": "Low Risk", "value": len(low_risk), "color": "#22c55e"},
        ],
        "top_predictions": [
            {
                "id": p.id,
                "module_name": p.module.name if p.module else "Unknown",
                "module_path": p.module.module_path if p.module else "Unknown",
                "risk_score": p.risk_score,
                "defect_probability": p.defect_probability,
                "risk_category": p.risk_category,
                "explanation": p.explanation,
            }
            for p in predictions[:10]
        ],
        "top_metrics": metrics_list[:10],
        "testing_summary": {
            "total": len(recommendations),
            "pending": pending_tests,
            "in_progress": in_progress_tests,
            "completed": completed_tests,
            "items": [
                {
                    "id": r.id,
                    "order": r.testing_order,
                    "module": r.module.name if r.module else "",
                    "priority": r.priority,
                    "type": r.recommendation_type,
                    "status": r.status,
                }
                for r in recommendations[:8]
            ]
        },
        "recent_commits": [
            {
                "sha": c.sha[:8],
                "message": c.message[:80] if c.message else "",
                "author": c.author_name,
                "date": c.committed_at.isoformat() if c.committed_at else None,
                "changes": c.total_changes,
            }
            for c in commits[:8]
        ]
    }
