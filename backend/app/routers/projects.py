from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models.project import Project
from ..models.user import User
from ..models.commit import Commit
from ..models.module import Module
from ..models.ml_model import Prediction
from ..schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, ProjectDetailResponse
from ..core.dependencies import get_current_user

router = APIRouter(prefix="/projects", tags=["Projects"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(data: ProjectCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = Project(
        owner_id=current_user.id,
        name=data.name.strip(),
        description=data.description.strip() if data.description else None,
        status="created"
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project

@router.get("", response_model=List[ProjectResponse])
def get_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Project).filter(Project.owner_id == current_user.id).order_by(Project.created_at.desc()).all()

@router.get("/{project_id}", response_model=ProjectDetailResponse)
def get_project_details(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    
    commit_count = db.query(Commit).filter(Commit.project_id == project_id).count()
    module_count = db.query(Module).filter(Module.project_id == project_id).count()
    prediction_count = db.query(Prediction).filter(Prediction.project_id == project_id).count()
    
    repo_dict = None
    if project.repository:
        r = project.repository
        repo_dict = {
            "id": r.id,
            "github_url": r.github_url,
            "owner": r.owner,
            "repo_name": r.repo_name,
            "full_name": r.full_name,
            "description": r.description,
            "default_branch": r.default_branch,
            "primary_language": r.primary_language,
            "is_private": r.is_private,
            "stars": r.stars,
            "forks": r.forks,
            "open_issues": r.open_issues,
            "total_commits_collected": r.total_commits_collected,
            "last_synced_at": r.last_synced_at.isoformat() if r.last_synced_at else None,
        }
    
    return ProjectDetailResponse(
        id=project.id,
        owner_id=project.owner_id,
        name=project.name,
        description=project.description,
        status=project.status,
        created_at=project.created_at,
        updated_at=project.updated_at,
        repository=repo_dict,
        commit_count=commit_count,
        module_count=module_count,
        prediction_count=prediction_count,
    )

@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(project_id: int, data: ProjectUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    if data.name is not None:
        project.name = data.name.strip()
    if data.description is not None:
        project.description = data.description.strip()
    db.commit()
    db.refresh(project)
    return project

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    db.delete(project)
    db.commit()
