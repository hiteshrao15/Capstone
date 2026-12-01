from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker
from testcontainers.community.postgres import PostgresContainer

import app.main as main_module
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.task import Task
from app.models.user import User


@pytest.fixture(scope="session")
def postgres_engine():
    with PostgresContainer(
        "postgres:16-alpine",
        username="taskapp_test",
        password="test-only-password",
        dbname="taskapp_test",
        driver="psycopg",
    ) as postgres:
        engine = create_engine(postgres.get_connection_url(), pool_pre_ping=True)
        yield engine
        engine.dispose()


@pytest.fixture()
def postgres_client(postgres_engine, monkeypatch):
    Base.metadata.drop_all(bind=postgres_engine)
    Base.metadata.create_all(bind=postgres_engine)
    monkeypatch.setattr(main_module, "engine", postgres_engine)
    postgres_session = sessionmaker(
        bind=postgres_engine, autoflush=False, autocommit=False
    )

    def override_get_db():
        db = postgres_session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client, postgres_session
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=postgres_engine)


@pytest.mark.postgres
def test_postgres_auth_task_persistence_and_database_health(postgres_client):
    client, postgres_session = postgres_client
    email = f"postgres-{uuid4().hex}@example.com"
    registration = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "full_name": "Postgres Test",
            "password": "postgres-test-pass-123",
        },
    )
    assert registration.status_code == 201

    login = client.post(
        "/api/auth/login",
        data={"username": email, "password": "postgres-test-pass-123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    created = client.post(
        "/api/tasks",
        headers=headers,
        json={
            "title": "Persist in PostgreSQL",
            "description": "Verify a committed row can be read back",
            "priority": "high",
            "due_date": "2027-01-15",
        },
    )
    assert created.status_code == 201

    with postgres_session() as db:
        stored_user = db.scalar(select(User).where(User.email == email))
        stored_task_count = db.scalar(
            select(func.count(Task.id)).where(Task.owner_id == stored_user.id)
        )
        assert stored_user is not None
        assert stored_user.hashed_password != "postgres-test-pass-123"
        assert stored_task_count == 1

    fetched = client.get(f"/api/tasks/{created.json()['id']}", headers=headers)
    health = client.get("/health")
    assert fetched.status_code == 200
    assert fetched.json()["title"] == "Persist in PostgreSQL"
    assert health.status_code == 200
    assert health.json() == {"status": "ok", "database": "connected"}
