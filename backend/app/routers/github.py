from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from ..database import get_db
from ..models.project import Project
from ..models.repository import Repository
from ..models.commit import Commit, ChangedFile
from ..models.module import Module
from ..models.user import User
from ..schemas.repository import RepositoryConnect, RepositoryValidate, RepositoryResponse
from ..schemas.github import CommitResponse, SyncRequest, GitHubValidationResponse
from ..core.dependencies import get_current_user
from ..services.github_service import GitHubService
from ..services.metrics_service import MetricsService

router = APIRouter(prefix="/github", tags=["GitHub"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.post("/validate", response_model=GitHubValidationResponse)
def validate_repository(data: RepositoryValidate, current_user: User = Depends(get_current_user)):
    svc = GitHubService(current_user.github_token)
    return svc.validate_repo(data.github_url)

@router.post("/{project_id}/connect", response_model=RepositoryResponse)
def connect_repository(
    project_id: int,
    data: RepositoryConnect,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = get_user_project(project_id, current_user, db)
    
    token = data.github_token if data.github_token else current_user.github_token
    svc = GitHubService(token)
    info = svc.validate_repo(data.github_url)
    
    if not info.get("valid"):
        raise HTTPException(status_code=400, detail=info.get("message", "Unable to validate repository."))
    
    if data.github_token:
        current_user.github_token = data.github_token.strip()
        db.commit()
    
    existing = db.query(Repository).filter(Repository.project_id == project_id).first()
    if existing:
        db.delete(existing)
        db.commit()
    
    repo = Repository(
        project_id=project_id,
        github_url=data.github_url.strip(),
        owner=info["owner"],
        repo_name=info["repo_name"],
        full_name=info["full_name"],
        description=info.get("description"),
        default_branch=info.get("default_branch", "main"),
        primary_language=info.get("primary_language"),
        is_private=info.get("is_private", False),
        stars=info.get("stars", 0),
        forks=info.get("forks", 0),
        open_issues=info.get("open_issues", 0),
        github_repo_id=info.get("github_repo_id"),
    )
    db.add(repo)
    project.status = "connected"
    db.commit()
    db.refresh(repo)
    return repo

@router.get("/{project_id}/commits", response_model=List[CommitResponse])
def get_commits(
    project_id: int,
    page: int = 1,
    per_page: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    get_user_project(project_id, current_user, db)
    offset = (page - 1) * per_page
    commits = db.query(Commit).filter(Commit.project_id == project_id)\
        .order_by(
            Commit.committed_at.isnot(None).desc(),
            Commit.committed_at.desc(),
        )\
        .offset(offset).limit(per_page).all()
    return commits

@router.post("/{project_id}/sync")
def sync_repository(
    project_id: int,
    data: SyncRequest = SyncRequest(),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = get_user_project(project_id, current_user, db)
    repo = db.query(Repository).filter(Repository.project_id == project_id).first()
    if not repo:
        raise HTTPException(status_code=400, detail="No GitHub repository connected to this project.")
    
    svc = GitHubService(current_user.github_token)
    existing_shas = set(r[0] for r in db.query(Commit.sha).filter(Commit.project_id == project_id).all())
    
    try:
        raw_commits = svc.collect_commits(
            owner=repo.owner,
            repo=repo.repo_name,
            branch=repo.default_branch,
            max_commits=data.max_commits
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch commit history from GitHub: {str(e)}")
    
    new_commits_count = 0
    modules_found = set()
    
    for c_info in raw_commits:
        if c_info["sha"] in existing_shas:
            continue
        
        commit = Commit(
            project_id=project_id,
            sha=c_info["sha"],
            message=(c_info.get("message") or "")[:1000],
            author_name=(c_info.get("author_name") or "Unknown")[:255],
            author_email=(c_info.get("author_email") or "")[:255],
            committed_at=c_info.get("committed_at"),
            additions=c_info.get("additions", 0),
            deletions=c_info.get("deletions", 0),
            total_changes=c_info.get("total_changes", 0),
            files_changed_count=c_info.get("files_changed_count", 0),
        )
        db.add(commit)
        db.flush()
        
        for f in c_info.get("files", []):
            fname = f.get("filename", "")
            if fname:
                cf = ChangedFile(
                    commit_id=commit.id,
                    filename=fname[:1000],
                    status=f.get("status", "modified")[:50],
                    additions=f.get("additions", 0),
                    deletions=f.get("deletions", 0),
                    changes=f.get("changes", 0),
                    previous_filename=f.get("previous_filename", "")[:1000] if f.get("previous_filename") else None,
                )
                db.add(cf)
                modules_found.add(fname)
        
        new_commits_count += 1
        existing_shas.add(c_info["sha"])
    
    # Register detected modules
    existing_modules = {m.module_path: m for m in db.query(Module).filter(Module.project_id == project_id).all()}
    for mod_path in modules_found:
        if mod_path not in existing_modules:
            lang = _detect_language(mod_path)
            new_mod = Module(
                project_id=project_id,
                name=mod_path.split("/")[-1] if "/" in mod_path else mod_path,
                module_path=mod_path,
                language=lang,
            )
            db.add(new_mod)
    
    repo.total_commits_collected = db.query(Commit).filter(Commit.project_id == project_id).count()
    repo.last_synced_at = datetime.utcnow()
    project.status = "analyzing"
    db.commit()
    
    # Automatically compute code metrics for updated modules
    metrics_svc = MetricsService(db, project_id)
    calculated_count = metrics_svc.calculate_all()
    
    project.status = "analyzed"
    db.commit()
    
    return {
        "message": f"Successfully synchronized {new_commits_count} commits and analyzed {calculated_count} modules.",
        "new_commits": new_commits_count,
        "total_commits": repo.total_commits_collected,
        "modules_analyzed": calculated_count,
    }

def _detect_language(path: str) -> str:
    ext_map = {
        ".py": "Python", ".js": "JavaScript", ".jsx": "JavaScript",
        ".ts": "TypeScript", ".tsx": "TypeScript", ".java": "Java",
        ".cpp": "C++", ".c": "C", ".cs": "C#", ".go": "Go",
        ".rb": "Ruby", ".php": "PHP", ".rs": "Rust", ".swift": "Swift",
        ".kt": "Kotlin", ".html": "HTML", ".css": "CSS", ".sql": "SQL",
    }
    for ext, lang in ext_map.items():
        if path.lower().endswith(ext):
            return lang
    return "Other"
