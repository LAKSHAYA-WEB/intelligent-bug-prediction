
def test_register_invalid_email(client):
    res = client.post("/api/auth/register", json={
        "username": "invaliduser",
        "email": "not-an-email",
        "password": "securepassword"
    })

    assert res.status_code == 422


def test_get_me_without_token(client):
    res = client.get("/api/auth/me")

    assert res.status_code in (401, 403)


def test_login_unknown_email(client):
    res = client.post("/api/auth/login", json={
        "email": "unknown@test.com",
        "password": "password123"
    })

    assert res.status_code == 401
