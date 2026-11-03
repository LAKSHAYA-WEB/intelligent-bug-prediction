def test_register_success(client):
    res = client.post("/api/auth/register", json={
        "username": "newdev",
        "email": "dev@predictivebug.org",
        "full_name": "New Developer",
        "password": "securepassword"
    })
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["user"]["username"] == "newdev"
    assert data["user"]["email"] == "dev@predictivebug.org"

def test_register_duplicate_email(client):
    client.post("/api/auth/register", json={
        "username": "user1",
        "email": "duplicate@test.com",
        "password": "password123"
    })
    res = client.post("/api/auth/register", json={
        "username": "user2",
        "email": "duplicate@test.com",
        "password": "password123"
    })
    assert res.status_code == 400
    assert "already exists" in res.json()["detail"]

def test_login_invalid_password(client):
    client.post("/api/auth/register", json={
        "username": "userlogin",
        "email": "userlogin@test.com",
        "password": "correctpassword"
    })
    res = client.post("/api/auth/login", json={
        "email": "userlogin@test.com",
        "password": "wrongpassword"
    })
    assert res.status_code == 401

def test_get_me(client, auth_headers):
    res = client.get("/api/auth/me", headers=auth_headers)
    assert res.status_code == 200
    assert res.json()["username"] == "tester"

def test_update_profile(client, auth_headers):
    res = client.put("/api/auth/profile", headers=auth_headers, json={
        "full_name": "Updated Name",
        "github_token": "ghp_mocktoken123"
    })
    assert res.status_code == 200
    assert res.json()["full_name"] == "Updated Name"
