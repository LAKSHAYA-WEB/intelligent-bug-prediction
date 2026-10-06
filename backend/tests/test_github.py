from app.routers.github import parse_github_url
import httpx


def get_auth_token(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "GitHub Tester",
            "email": "githubtester@example.com",
            "password": "test123456"
        }
    )

    return response.json()["access_token"]


def create_project(client, token, repository_url):
    response = client.post(
        "/api/projects/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": "GitHub Test Project",
            "description": "Testing GitHub integration",
            "repository_url": repository_url
        }
    )

    return response


def test_parse_valid_github_url():
    result = parse_github_url(
        "https://github.com/LAKSHAYA-WEB/personal-portfolio"
    )

    assert result == (
        "LAKSHAYA-WEB",
        "personal-portfolio"
    )


def test_parse_invalid_github_url():
    result = parse_github_url(
        "https://example.com/test/project"
    )

    assert result is None


def test_parse_github_url_without_https():
    result = parse_github_url(
        "github.com/LAKSHAYA-WEB/personal-portfolio"
    )

    assert result == (
        "LAKSHAYA-WEB",
        "personal-portfolio"
    )


def test_github_validation_rejects_invalid_url(client):
    token = get_auth_token(client)

    project_response = create_project(
        client,
        token,
        "https://example.com/not-github"
    )

    assert project_response.status_code == 201

    project_id = project_response.json()["id"]

    response = client.post(
        f"/api/github/validate/{project_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 400
    assert "valid GitHub repository URLs" in response.json()["detail"]


def test_parse_github_url_with_www():
    result = parse_github_url(
        "https://www.github.com/LAKSHAYA-WEB/intelligent-bug-prediction"
    )

    assert result == (
        "LAKSHAYA-WEB",
        "intelligent-bug-prediction"
    )


def test_parse_github_url_with_trailing_slash():
    result = parse_github_url(
        "https://github.com/LAKSHAYA-WEB/intelligent-bug-prediction/"
    )

    assert result == (
        "LAKSHAYA-WEB",
        "intelligent-bug-prediction"
    )


def test_parse_github_url_rejects_invalid_path():
    result = parse_github_url(
        "https://github.com/LAKSHAYA-WEB"
    )

    assert result is None


def test_parse_github_url_rejects_non_github_domain():
    result = parse_github_url(
        "https://gitlab.com/LAKSHAYA-WEB/intelligent-bug-prediction"
    )

    assert result is None


class MockResponse:
    def __init__(self, status_code, data):
        self.status_code = status_code
        self._data = data

    def json(self):
        return self._data


class MockClient:
    def __init__(self, response):
        self.response = response

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_value, traceback):
        pass

    async def get(self, *args, **kwargs):
        return self.response


def test_github_validation_success(client, monkeypatch):
    token = get_auth_token(client)

    project_response = create_project(
        client,
        token,
        "https://github.com/LAKSHAYA-WEB/intelligent-bug-prediction"
    )

    project_id = project_response.json()["id"]

    mock_response = MockResponse(
        200,
        {
            "full_name": "LAKSHAYA-WEB/intelligent-bug-prediction",
            "description": "Intelligent bug prediction project",
            "default_branch": "main",
            "language": "Python",
            "stargazers_count": 5,
            "forks_count": 2,
            "private": False,
            "html_url": "https://github.com/LAKSHAYA-WEB/intelligent-bug-prediction"
        }
    )

    monkeypatch.setattr(
        httpx,
        "AsyncClient",
        lambda *args, **kwargs: MockClient(mock_response)
    )

    response = client.post(
        f"/api/github/validate/{project_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["valid"] is True
    assert data["repository"]["full_name"] == (
        "LAKSHAYA-WEB/intelligent-bug-prediction"
    )
    assert data["repository"]["language"] == "Python"


def test_github_validation_repository_not_found(client, monkeypatch):
    token = get_auth_token(client)

    project_response = create_project(
        client,
        token,
        "https://github.com/unknown/nonexistent-repository"
    )

    project_id = project_response.json()["id"]

    mock_response = MockResponse(
        404,
        {"message": "Not Found"}
    )

    monkeypatch.setattr(
        httpx,
        "AsyncClient",
        lambda *args, **kwargs: MockClient(mock_response)
    )

    response = client.post(
        f"/api/github/validate/{project_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 400
    assert "Repository not found" in response.json()["detail"]


def test_github_validation_api_failure(client, monkeypatch):
    token = get_auth_token(client)

    project_response = create_project(
        client,
        token,
        "https://github.com/LAKSHAYA-WEB/intelligent-bug-prediction"
    )

    project_id = project_response.json()["id"]

    mock_response = MockResponse(
        500,
        {"message": "Internal Server Error"}
    )

    monkeypatch.setattr(
        httpx,
        "AsyncClient",
        lambda *args, **kwargs: MockClient(mock_response)
    )

    response = client.post(
        f"/api/github/validate/{project_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 502


def test_repository_details_success(client, monkeypatch):
    token = get_auth_token(client)

    project_response = create_project(
        client,
        token,
        "https://github.com/LAKSHAYA-WEB/intelligent-bug-prediction"
    )

    project_id = project_response.json()["id"]

    mock_response = MockResponse(
        200,
        {
            "full_name": "LAKSHAYA-WEB/intelligent-bug-prediction",
            "description": "Intelligent bug prediction project",
            "default_branch": "main",
            "language": "Python",
            "stargazers_count": 5,
            "forks_count": 2,
            "private": False,
            "html_url": "https://github.com/LAKSHAYA-WEB/intelligent-bug-prediction"
        }
    )

    monkeypatch.setattr(
        httpx,
        "AsyncClient",
        lambda *args, **kwargs: MockClient(mock_response)
    )

    response = client.get(
        f"/api/github/details/{project_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert data["full_name"] == (
        "LAKSHAYA-WEB/intelligent-bug-prediction"
    )
    assert data["default_branch"] == "main"
    assert data["language"] == "Python"


def test_github_validation_requires_authentication(client):
    response = client.post("/api/github/validate/1")

    assert response.status_code == 403