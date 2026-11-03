import requests
from typing import Optional, List, Dict, Any
from datetime import datetime
import time
import base64

class GitHubService:
    BASE_URL = "https://api.github.com"
    
    def __init__(self, token: Optional[str] = None):
        self.token = token
        self.session = requests.Session()
        self.session.headers.update({
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "PredictiveBug/1.0",
        })
        if token and token.strip():
            self.session.headers["Authorization"] = f"token {token.strip()}"
    
    def _get(self, url: str, params: dict = None) -> requests.Response:
        resp = self.session.get(url, params=params, timeout=30)
        return resp
    
    def validate_repo(self, github_url: str) -> Dict[str, Any]:
        try:
            url = github_url.strip().rstrip("/")
            if url.endswith(".git"):
                url = url[:-4]
            
            parts = url.replace("https://github.com/", "").replace("http://github.com/", "").split("/")
            if len(parts) < 2:
                return {
                    "valid": False,
                    "message": "Invalid GitHub repository URL format. Use format: https://github.com/owner/repository"
                }
            
            owner, repo_name = parts[0].strip(), parts[1].strip()
            if not owner or not repo_name:
                return {"valid": False, "message": "Owner and repository name could not be parsed."}
            
            resp = self._get(f"{self.BASE_URL}/repos/{owner}/{repo_name}")
            
            if resp.status_code == 404:
                return {
                    "valid": False,
                    "message": "Repository not found or private. If it is private, configure your GitHub Personal Access Token."
                }
            if resp.status_code == 403:
                return {"valid": False, "message": "Access restricted or GitHub rate limit reached. Please supply an access token."}
            if resp.status_code != 200:
                return {"valid": False, "message": f"GitHub API responded with code {resp.status_code}"}
            
            data = resp.json()
            return {
                "valid": True,
                "owner": data["owner"]["login"],
                "repo_name": data["name"],
                "full_name": data["full_name"],
                "description": data.get("description") or "",
                "default_branch": data.get("default_branch", "main"),
                "primary_language": data.get("language") or "Other",
                "is_private": data.get("private", False),
                "stars": data.get("stargazers_count", 0),
                "forks": data.get("forks_count", 0),
                "open_issues": data.get("open_issues_count", 0),
                "github_repo_id": data.get("id"),
                "message": "Repository verified successfully."
            }
        except requests.exceptions.RequestException as e:
            return {"valid": False, "message": f"Network error contacting GitHub: {str(e)}"}
        except Exception as e:
            return {"valid": False, "message": f"Unexpected error: {str(e)}"}
    
    def collect_commits(self, owner: str, repo: str, branch: str = "main", max_commits: int = 200) -> List[Dict]:
        commits = []
        page = 1
        per_page = min(max_commits, 50)
        
        while len(commits) < max_commits:
            resp = self._get(
                f"{self.BASE_URL}/repos/{owner}/{repo}/commits",
                params={"sha": branch, "per_page": per_page, "page": page}
            )
            
            if resp.status_code == 409 or resp.status_code != 200:
                break
            
            batch = resp.json()
            if not isinstance(batch, list) or not batch:
                break
            
            for c in batch:
                if len(commits) >= max_commits:
                    break
                
                commit_info = {
                    "sha": c["sha"],
                    "message": c["commit"]["message"] if "commit" in c and "message" in c["commit"] else "",
                    "author_name": (c["commit"]["author"].get("name") if c.get("commit") and c["commit"].get("author") else "") or (c.get("author", {}) or {}).get("login", "Unknown"),
                    "author_email": c["commit"]["author"].get("email") if c.get("commit") and c["commit"].get("author") else "",
                    "committed_at": self._parse_date(c["commit"]["author"].get("date") if c.get("commit") and c["commit"].get("author") else None),
                    "additions": 0,
                    "deletions": 0,
                    "total_changes": 0,
                    "files_changed_count": 0,
                    "files": [],
                }
                
                # Fetch detailed commit stats and files if possible
                detail_resp = self._get(f"{self.BASE_URL}/repos/{owner}/{repo}/commits/{c['sha']}")
                if detail_resp.status_code == 200:
                    detail = detail_resp.json()
                    stats = detail.get("stats", {})
                    commit_info["additions"] = stats.get("additions", 0)
                    commit_info["deletions"] = stats.get("deletions", 0)
                    commit_info["total_changes"] = stats.get("total", 0)
                    
                    files = detail.get("files", [])
                    commit_info["files_changed_count"] = len(files)
                    for f in files:
                        commit_info["files"].append({
                            "filename": f.get("filename", ""),
                            "status": f.get("status", "modified"),
                            "additions": f.get("additions", 0),
                            "deletions": f.get("deletions", 0),
                            "changes": f.get("changes", 0),
                            "previous_filename": f.get("previous_filename"),
                        })
                
                commits.append(commit_info)
                
                # Pace requests if using unauthenticated client
                if not self.token:
                    time.sleep(0.05)
            
            page += 1
            if len(batch) < per_page:
                break
        
        return commits
    
    def collect_issues(self, owner: str, repo: str, labels: Optional[List[str]] = None, state: str = "all") -> List[Dict]:
        issues = []
        page = 1
        
        while len(issues) < 200:
            params = {"state": state, "per_page": 50, "page": page}
            if labels:
                params["labels"] = ",".join(labels)
            
            resp = self._get(f"{self.BASE_URL}/repos/{owner}/{repo}/issues", params=params)
            if resp.status_code != 200:
                break
            
            batch = resp.json()
            if not isinstance(batch, list) or not batch:
                break
            
            for item in batch:
                if "pull_request" in item:
                    continue  # Filter out pull requests
                
                label_names = [l.get("name", "") for l in item.get("labels", []) if isinstance(l, dict)]
                issues.append({
                    "github_issue_id": item["id"],
                    "issue_number": item["number"],
                    "title": item.get("title", ""),
                    "description": item.get("body", "") or "",
                    "labels": ",".join(label_names),
                    "state": item.get("state", "closed"),
                    "created_at": self._parse_date(item.get("created_at")),
                    "closed_at": self._parse_date(item.get("closed_at")),
                })
            
            page += 1
            if len(batch) < 50:
                break
        
        return issues
    
    def get_file_content(self, owner: str, repo: str, path: str, ref: Optional[str] = None) -> Optional[str]:
        params = {}
        if ref:
            params["ref"] = ref
        resp = self._get(f"{self.BASE_URL}/repos/{owner}/{repo}/contents/{path}", params=params)
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, dict) and data.get("encoding") == "base64":
                try:
                    return base64.b64decode(data["content"]).decode("utf-8", errors="replace")
                except Exception:
                    return None
        return None
    
    def _parse_date(self, date_str: Optional[str]) -> Optional[datetime]:
        if not date_str:
            return None
        try:
            return datetime.fromisoformat(date_str.replace("Z", "+00:00")).replace(tzinfo=None)
        except Exception:
            return None
