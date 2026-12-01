def register(client, email="alex@example.com"):
    return client.post(
        "/api/auth/register",
        json={"email": email, "full_name": "Alex Morgan", "password": "secure-pass-123"},
    )


def test_registration_hashes_password_and_login_returns_token(client):
    response = register(client)
    assert response.status_code == 201
    assert response.json()["email"] == "alex@example.com"
    assert "hashed_password" not in response.json()

    login_response = client.post(
        "/api/auth/login",
        data={"username": "alex@example.com", "password": "secure-pass-123"},
    )
    assert login_response.status_code == 200
    assert login_response.json()["token_type"] == "bearer"
    assert login_response.json()["access_token"]


def test_duplicate_registration_and_invalid_login_are_rejected(client):
    register(client)
    duplicate = register(client)
    invalid_login = client.post(
        "/api/auth/login", data={"username": "alex@example.com", "password": "wrong-password"}
    )

    assert duplicate.status_code == 409
    assert invalid_login.status_code == 401


def test_registration_validates_email_name_and_password(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "not-an-email", "full_name": "A", "password": "short"},
    )
    assert response.status_code == 422


def test_me_requires_and_accepts_authentication(client):
    register(client)
    token = client.post(
        "/api/auth/login",
        data={"username": "alex@example.com", "password": "secure-pass-123"},
    ).json()["access_token"]

    assert client.get("/api/auth/me").status_code == 401
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    assert response.json()["full_name"] == "Alex Morgan"
