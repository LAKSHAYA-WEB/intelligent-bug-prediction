# Planned for a future sprint.
# Do not implement in Sprint 1.
def test_register_user(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test User",
            "email": "testuser@example.com",
            "password": "test123456"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["name"] == "Test User"
    assert data["user"]["email"] == "testuser@example.com"


def test_duplicate_registration(client):
    user = {
        "name": "Test User",
        "email": "duplicate@example.com",
        "password": "test123456"
    }

    first_response = client.post(
        "/api/auth/register",
        json=user
    )

    assert first_response.status_code == 201

    second_response = client.post(
        "/api/auth/register",
        json=user
    )

    assert second_response.status_code == 409
    assert second_response.json()["detail"] == "Email already registered"


def test_login_success(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Login User",
            "email": "login@example.com",
            "password": "test123456"
        }
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "login@example.com",
            "password": "test123456"
        }
    )

    assert response.status_code == 200

    data = response.json()

    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_login_wrong_password(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Wrong Password",
            "email": "wrong@example.com",
            "password": "test123456"
        }
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "wrong@example.com",
            "password": "wrongpassword"
        }
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"