from sqlalchemy.exc import SQLAlchemyError

import app.main as main_module


def test_authentication_and_task_validation_errors_have_expected_statuses(client):
    registration = client.post(
        "/api/auth/register",
        json={
            "email": "invalid-flow@example.com",
            "full_name": "Valid Name",
            "password": "secure-pass-123",
        },
    )
    duplicate = client.post(
        "/api/auth/register",
        json={
            "email": "invalid-flow@example.com",
            "full_name": "Valid Name",
            "password": "secure-pass-123",
        },
    )
    bad_login = client.post(
        "/api/auth/login",
        data={"username": "invalid-flow@example.com", "password": "incorrect-pass"},
    )
    token = client.post(
        "/api/auth/login",
        data={"username": "invalid-flow@example.com", "password": "secure-pass-123"},
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    invalid_create = client.post(
        "/api/tasks",
        headers=headers,
        json={"title": "valid title", "status": "blocked"},
    )
    invalid_update = client.patch(
        "/api/tasks/999", headers=headers, json={"title": None}
    )

    assert registration.status_code == 201
    assert duplicate.status_code == 409
    assert duplicate.json()["detail"]
    assert bad_login.status_code == 401
    assert bad_login.json()["detail"] == "Incorrect email or password"
    assert invalid_create.status_code == 422
    assert invalid_update.status_code == 422


def test_database_unavailability_returns_service_unavailable(client, monkeypatch):
    class UnavailableDatabase:
        def connect(self):
            raise SQLAlchemyError("database is unavailable")

    monkeypatch.setattr(main_module, "engine", UnavailableDatabase())

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"detail": "Database unavailable"}
