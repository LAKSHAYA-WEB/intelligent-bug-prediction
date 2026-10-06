# Planned for a future sprint.
# Do not implement in Sprint 1.
def get_auth_token(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Project Tester",
            "email": "projecttester@example.com",
            "password": "test123456"
        }
    )

    return response.json()["access_token"]


def test_create_project(client):
    token = get_auth_token(client)

    response = client.post(
        "/api/projects/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": "Test Project",
            "description": "Project created during unit testing",
            "repository_url": "https://github.com/LAKSHAYA-WEB/personal-portfolio"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["name"] == "Test Project"
    assert data["description"] == "Project created during unit testing"
    assert data["repository_valid"] is False


def test_list_projects(client):
    token = get_auth_token(client)

    client.post(
        "/api/projects/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": "Project One",
            "description": "First test project",
            "repository_url": "https://github.com/test/test"
        }
    )

    response = client.get(
        "/api/projects/",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data) == 1
    assert data[0]["name"] == "Project One"


def test_get_project(client):
    token = get_auth_token(client)

    create_response = client.post(
        "/api/projects/",
        headers={
            "Authorization": f"Bearer {token}"
        },
        json={
            "name": "Get Project Test",
            "description": "Testing project retrieval",
            "repository_url": "https://github.com/test/test"
        }
    )

    project_id = create_response.json()["id"]

    response = client.get(
        f"/api/projects/{project_id}",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200
    assert response.json()["id"] == project_id
    assert response.json()["name"] == "Get Project Test"


def test_project_requires_authentication(client):
    response = client.get("/api/projects/")

    assert response.status_code in [401, 403]