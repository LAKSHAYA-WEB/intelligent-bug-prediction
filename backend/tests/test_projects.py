from sqlalchemy import select
from sqlalchemy.dialects import mysql

from app.models.commit import Commit


def test_create_project(client, auth_headers):
    res = client.post("/api/projects", headers=auth_headers, json={
        "name": "PredictiveBug Core",
        "description": "Core prediction module"
    })
    assert res.status_code == 201
    data = res.json()
    assert data["name"] == "PredictiveBug Core"
    assert data["status"] == "created"


def test_mysql_commit_ordering_does_not_use_nulls_last():
    stmt = select(Commit).order_by(
        Commit.committed_at.isnot(None).desc(),
        Commit.committed_at.desc(),
    )
    sql = str(stmt.compile(dialect=mysql.dialect()))
    assert "NULLS LAST" not in sql.upper()

def test_list_projects(client, auth_headers):
    client.post("/api/projects", headers=auth_headers, json={"name": "Project A"})
    client.post("/api/projects", headers=auth_headers, json={"name": "Project B"})
    res = client.get("/api/projects", headers=auth_headers)
    assert res.status_code == 200
    names = [p["name"] for p in res.json()]
    assert "Project A" in names
    assert "Project B" in names

def test_get_project_detail(client, auth_headers):
    c_res = client.post("/api/projects", headers=auth_headers, json={"name": "Detail Test"})
    pid = c_res.json()["id"]
    res = client.get(f"/api/projects/{pid}", headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["id"] == pid
    assert "commit_count" in res.json()
    assert "module_count" in res.json()

def test_update_project(client, auth_headers):
    c_res = client.post("/api/projects", headers=auth_headers, json={"name": "Old Name"})
    pid = c_res.json()["id"]
    res = client.put(f"/api/projects/{pid}", headers=auth_headers, json={"name": "New Name"})
    assert res.status_code == 200
    assert res.json()["name"] == "New Name"

def test_delete_project(client, auth_headers):
    c_res = client.post("/api/projects", headers=auth_headers, json={"name": "To Delete"})
    pid = c_res.json()["id"]
    del_res = client.delete(f"/api/projects/{pid}", headers=auth_headers)
    assert del_res.status_code == 204
    get_res = client.get(f"/api/projects/{pid}", headers=auth_headers)
    assert get_res.status_code == 404
def test_get_nonexistent_project_returns_404(client, auth_headers):
    res = client.get("/api/projects/999999", headers=auth_headers)
    assert res.status_code == 404


def test_update_nonexistent_project_returns_404(client, auth_headers):
    res = client.put(
        "/api/projects/999999",
        headers=auth_headers,
        json={"name": "Changed Name"},
    )
    assert res.status_code == 404
def test_user_cannot_view_another_users_project(
    client, auth_headers, second_auth_headers
):
    project_res = client.post(
        "/api/projects",
        headers=auth_headers,
        json={"name": "Private Project"},
    )
    project_id = project_res.json()["id"]

    res = client.get(
        f"/api/projects/{project_id}",
        headers=second_auth_headers,
    )

    assert res.status_code == 404
    assert res.json()["detail"] == "Project not found."