from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import csv
import io
from datetime import datetime
from ..database import get_db
from ..models.project import Project
from ..models.repository import Repository
from ..models.bug import HistoricalBug, ModuleDefect
from ..models.module import Module
from ..models.user import User
from ..core.dependencies import get_current_user
from ..services.github_service import GitHubService
from ..services.metrics_service import MetricsService

router = APIRouter(prefix="/bugs", tags=["Historical Bugs"])

BUG_KEYWORDS = ["bug", "defect", "fix", "fault", "crash", "error", "broken", "issue", "regression", "failure"]

def is_defect_related(title: str, labels: str, body: str = "") -> bool:
    combined = f"{title} {labels} {body}".lower()
    return any(kw in combined for kw in BUG_KEYWORDS)

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.get("/{project_id}")
def get_bugs(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    get_user_project(project_id, current_user, db)
    bugs = db.query(HistoricalBug).filter(HistoricalBug.project_id == project_id)\
        .order_by(HistoricalBug.created_at.desc()).all()
    
    return [
        {
            "id": b.id,
            "issue_number": b.issue_number,
            "title": b.title,
            "description": b.description[:250] if b.description else "",
            "labels": b.labels,
            "state": b.state,
            "source": b.source,
            "created_at_github": b.created_at_github.isoformat() if b.created_at_github else None,
            "closed_at_github": b.closed_at_github.isoformat() if b.closed_at_github else None,
            "created_at": b.created_at.isoformat() if b.created_at else None,
        }
        for b in bugs
    ]

@router.post("/collect/{project_id}")
def collect_github_bugs(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    repo = db.query(Repository).filter(Repository.project_id == project_id).first()
    if not repo:
        raise HTTPException(status_code=400, detail="Connect a GitHub repository before collecting issues.")
    
    svc = GitHubService(current_user.github_token)
    
    # Try collecting bug labeled issues first
    raw_issues = svc.collect_issues(owner=repo.owner, repo=repo.repo_name, labels=["bug"])
    if not raw_issues or len(raw_issues) < 5:
        # Fallback to collecting all closed/open issues and filtering by defect keywords
        raw_issues = svc.collect_issues(owner=repo.owner, repo=repo.repo_name, state="all")
    
    existing_issue_ids = set(
        r[0] for r in db.query(HistoricalBug.github_issue_id).filter(
            HistoricalBug.project_id == project_id,
            HistoricalBug.github_issue_id.isnot(None)
        ).all()
    )
    
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    
    added_count = 0
    for item in raw_issues:
        gid = item.get("github_issue_id")
        if gid in existing_issue_ids:
            continue
        
        title = item.get("title", "")
        labels = item.get("labels", "")
        desc = item.get("description", "")
        
        if not is_defect_related(title, labels, desc):
            continue
        
        bug = HistoricalBug(
            project_id=project_id,
            github_issue_id=gid,
            issue_number=item.get("issue_number"),
            title=title[:1000],
            description=desc[:5000] if desc else None,
            labels=labels,
            state=item.get("state", "closed"),
            source="github",
            created_at_github=item.get("created_at"),
            closed_at_github=item.get("closed_at"),
        )
        db.add(bug)
        db.flush()
        
        # Link affected modules if mentioned in issue text
        for mod in modules:
            mod_slug = mod.name.lower()
            if mod.module_path.lower() in (title + desc).lower() or (len(mod_slug) > 3 and mod_slug in (title + desc).lower()):
                m_defect = ModuleDefect(
                    bug_id=bug.id,
                    module_path=mod.module_path,
                    is_confirmed=True,
                )
                db.add(m_defect)
        
        added_count += 1
        existing_issue_ids.add(gid)
        
    db.commit()
    
    # Recalculate metrics to reflect historical defects
    MetricsService(db, project_id).calculate_all()
    
    return {
        "message": f"Collected {added_count} defect issues from GitHub.",
        "new_bugs": added_count,
        "total_bugs": db.query(HistoricalBug).filter(HistoricalBug.project_id == project_id).count(),
    }

@router.post("/upload/{project_id}")
async def upload_bug_csv(
    project_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = get_user_project(project_id, current_user, db)
    
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported.")
    
    content = await file.read()
    try:
        decoded = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(decoded))
        rows = list(reader)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV file: {str(e)}")
    
    added_count = 0
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    
    for row in rows:
        title = row.get("title") or row.get("Title") or row.get("summary") or row.get("bug_id") or ""
        if not title.strip():
            continue
        
        desc = row.get("description") or row.get("Description") or row.get("details") or ""
        labels = row.get("labels") or row.get("Labels") or "bug,defect"
        state = row.get("state") or row.get("status") or "closed"
        affected_module = row.get("module") or row.get("file") or row.get("component") or ""
        
        bug = HistoricalBug(
            project_id=project_id,
            title=title.strip()[:1000],
            description=desc.strip()[:5000] if desc else None,
            labels=labels[:255],
            state=state[:50],
            source="csv",
        )
        db.add(bug)
        db.flush()
        
        if affected_module:
            db.add(ModuleDefect(
                bug_id=bug.id,
                module_path=affected_module.strip()[:1000],
                is_confirmed=True
            ))
            
        added_count += 1
        
    db.commit()
    
    # Recalculate metrics
    MetricsService(db, project_id).calculate_all()
    
    return {
        "message": f"Successfully imported {added_count} defect records from CSV.",
        "imported_count": added_count,
        "total_bugs": db.query(HistoricalBug).filter(HistoricalBug.project_id == project_id).count(),
    }
