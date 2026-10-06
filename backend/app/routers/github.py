import re
import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.project import Project
from app.models.user import User

router = APIRouter()

GITHUB_PATTERN = re.compile(
    r"^(?:https?://)?(?:www\.)?github\.com/([^/]+)/([^/#?]+?)/?$",
    re.IGNORECASE
)

def parse_github_url(url: str):
    clean = url.strip()
    match = GITHUB_PATTERN.match(clean)
    if not match:
        return None
    owner, repo = match.groups()
    return owner, repo

@router.post("/validate/{project_id}")
async def validate_repository(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    parsed = parse_github_url(project.repository_url)
    if not parsed:
        project.repository_valid = False
        db.commit()
        raise HTTPException(
            status_code=400,
            detail="Only valid GitHub repository URLs are supported in Sprint 1"
        )

    owner, repo = parsed
    url = f"{settings.github_api_url}/repos/{owner}/{repo}"

    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(
            url,
            headers={"Accept": "application/vnd.github+json"}
        )

    if response.status_code == 200:
        data = response.json()
        project.repository_valid = True
        db.commit()

        return {
            "valid": True,
            "message": "GitHub repository is valid",
            "repository": {
                "full_name": data.get("full_name"),
                "description": data.get("description"),
                "default_branch": data.get("default_branch"),
                "language": data.get("language"),
                "stars": data.get("stargazers_count"),
                "forks": data.get("forks_count"),
                "private": data.get("private"),
                "html_url": data.get("html_url")
            }
        }

    project.repository_valid = False
    db.commit()

    if response.status_code == 404:
        raise HTTPException(
            status_code=400,
            detail="Repository not found or not publicly accessible"
        )

    raise HTTPException(
        status_code=502,
        detail="GitHub API could not validate the repository"
    )

@router.get("/details/{project_id}")
async def repository_details(
    project_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    parsed = parse_github_url(project.repository_url)
    if not parsed:
        raise HTTPException(status_code=400, detail="Invalid GitHub URL")

    owner, repo = parsed

    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(
            f"{settings.github_api_url}/repos/{owner}/{repo}",
            headers={"Accept": "application/vnd.github+json"}
        )

    if response.status_code != 200:
        raise HTTPException(status_code=400, detail="Unable to fetch repository")

    data = response.json()
    return {
        "full_name": data.get("full_name"),
        "description": data.get("description"),
        "default_branch": data.get("default_branch"),
        "language": data.get("language"),
        "stars": data.get("stargazers_count"),
        "forks": data.get("forks_count"),
        "private": data.get("private"),
        "html_url": data.get("html_url")
    }
