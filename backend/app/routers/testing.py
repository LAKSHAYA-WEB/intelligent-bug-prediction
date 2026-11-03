from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from ..database import get_db
from ..models.project import Project
from ..models.module import Module
from ..models.ml_model import Prediction
from ..models.testing import TestingRecommendation, TestingResult
from ..models.user import User
from ..schemas.testing import TestingResultCreate, TestingStatusUpdate
from ..core.dependencies import get_current_user

router = APIRouter(prefix="/testing", tags=["Intelligent Testing"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.get("/recommendations/{project_id}")
def get_recommendations(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    recs = db.query(TestingRecommendation).filter(TestingRecommendation.project_id == project_id)\
        .order_by(TestingRecommendation.testing_order.asc()).all()
    
    # If no recommendations exist, generate them
    if not recs:
        generate_recommendations(project_id, current_user, db)
        recs = db.query(TestingRecommendation).filter(TestingRecommendation.project_id == project_id)\
            .order_by(TestingRecommendation.testing_order.asc()).all()
            
    results = []
    for r in recs:
        results.append({
            "id": r.id,
            "module_id": r.module_id,
            "module_name": r.module.name if r.module else "",
            "module_path": r.module.module_path if r.module else "",
            "priority": r.priority,
            "priority_score": r.priority_score,
            "recommendation_type": r.recommendation_type,
            "explanation": r.explanation,
            "status": r.status,
            "testing_order": r.testing_order,
            "results_count": len(r.results) if r.results else 0,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        })
    return results

@router.post("/generate/{project_id}")
def generate_recommendations(
    project_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    
    # Clear existing recommendations
    db.query(TestingRecommendation).filter(TestingRecommendation.project_id == project_id).delete()
    
    # Find modules and predictions
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    if not modules:
        return {"message": "No modules available to prioritize.", "count": 0}
    
    predictions = {p.module_id: p for p in db.query(Prediction).filter(Prediction.project_id == project_id).all()}
    
    scored_items = []
    for m in modules:
        pred = predictions.get(m.id)
        metrics = m.metrics
        
        # Priority score incorporates ML risk (50%), Code Complexity (20%), Code Churn (15%), Defects (15%)
        risk_score = pred.risk_score if pred else 30.0
        cc = metrics.cyclomatic_complexity if metrics else 1.0
        churn = metrics.code_churn if metrics else 0
        defects = metrics.historical_defect_count if metrics else 0
        
        composite_score = (
            (risk_score * 0.50) +
            (min(cc, 30.0) / 30.0 * 20.0) +
            (min(churn, 1000) / 1000.0 * 15.0) +
            (min(defects, 5) / 5.0 * 15.0)
        )
        composite_score = round(min(100.0, composite_score), 2)
        
        if composite_score >= 65.0:
            priority = "HIGH"
            rec_type = "Comprehensive Unit & Integration Test"
        elif composite_score >= 40.0:
            priority = "MEDIUM"
            rec_type = "Integration & Boundary Test"
        else:
            priority = "LOW"
            rec_type = "Smoke & Standard Unit Test"
            
        reasons = []
        if pred and pred.risk_score >= 60.0:
            reasons.append(f"High ML defect probability ({pred.defect_probability:.1%})")
        if cc > 10.0:
            reasons.append(f"High cyclomatic complexity ({cc:.1f})")
        if churn > 500:
            reasons.append(f"High churn ({churn} lines changed)")
        if defects > 0:
            reasons.append(f"{defects} historical bug(s)")
            
        explanation = "; ".join(reasons) if reasons else "Standard test coverage recommended."
        if churn > 800:
            explanation += " Critical: Regression testing strongly recommended due to high modification churn."
            
        scored_items.append({
            "module_id": m.id,
            "priority": priority,
            "priority_score": composite_score,
            "recommendation_type": rec_type,
            "explanation": explanation,
        })
    
    # Sort strictly descending by priority score
    scored_items.sort(key=lambda x: x["priority_score"], reverse=True)
    
    for idx, item in enumerate(scored_items):
        rec = TestingRecommendation(
            project_id=project_id,
            module_id=item["module_id"],
            priority=item["priority"],
            priority_score=item["priority_score"],
            recommendation_type=item["recommendation_type"],
            explanation=item["explanation"],
            status="pending",
            testing_order=idx + 1,
        )
        db.add(rec)
        
    db.commit()
    return {"message": f"Generated {len(scored_items)} test recommendations in optimal execution order.", "count": len(scored_items)}

@router.put("/recommendations/{rec_id}/status")
def update_recommendation_status(
    rec_id: int,
    data: TestingStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rec = db.query(TestingRecommendation).filter(TestingRecommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Testing recommendation not found.")
    
    get_user_project(rec.project_id, current_user, db)
    valid_statuses = ["pending", "in_progress", "completed", "skipped"]
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of: {valid_statuses}")
    
    rec.status = data.status
    rec.updated_at = datetime.utcnow()
    db.commit()
    return {"message": "Status updated successfully.", "id": rec_id, "status": rec.status}

@router.post("/results")
def record_test_result(
    data: TestingResultCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rec = db.query(TestingRecommendation).filter(TestingRecommendation.id == data.recommendation_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Testing recommendation record not found.")
    
    get_user_project(rec.project_id, current_user, db)
    
    result = TestingResult(
        recommendation_id=data.recommendation_id,
        tester_name=data.tester_name.strip() if data.tester_name else current_user.username,
        result_status=data.result_status.strip().lower(),
        defects_found=max(0, data.defects_found),
        notes=data.notes.strip() if data.notes else None,
        tested_at=datetime.utcnow(),
    )
    db.add(result)
    
    rec.status = "completed"
    rec.updated_at = datetime.utcnow()
    db.commit()
    
    return {"message": "Test execution result recorded successfully.", "result_id": result.id}
