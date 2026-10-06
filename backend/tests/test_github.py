from app.routers.github import parse_github_url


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