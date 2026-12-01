def create_user_and_token(client, email="alex@example.com"):
    client.post(
        "/api/auth/register",
        json={"email": email, "full_name": "Alex Morgan", "password": "secure-pass-123"},
    )
    token = client.post(
        "/api/auth/login",
        data={"username": email, "password": "secure-pass-123"},
    ).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_task_crud_and_stats(client):
    headers = create_user_and_token(client)
    created = client.post(
        "/api/tasks",
        headers=headers,
        json={
            "title": "  Ship dashboard ",
            "description": "First release",
            "priority": "high",
            "due_date": "2027-01-15",
        },
    )
    assert created.status_code == 201
    task = created.json()
    assert task["title"] == "Ship dashboard"
    task_id = task["id"]

    updated = client.patch(
        f"/api/tasks/{task_id}", headers=headers, json={"status": "done", "priority": "low"}
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "done"

    stats = client.get("/api/tasks/stats", headers=headers).json()
    assert stats == {"total": 1, "todo": 0, "in_progress": 0, "done": 1, "overdue": 0}
    assert len(client.get("/api/tasks?q=dashboard", headers=headers).json()) == 1
    assert client.delete(f"/api/tasks/{task_id}", headers=headers).status_code == 204
    assert client.get(f"/api/tasks/{task_id}", headers=headers).status_code == 404


def test_task_validation_and_owner_isolation(client):
    owner_headers = create_user_and_token(client, "owner@example.com")
    other_headers = create_user_and_token(client, "other@example.com")

    invalid_task = client.post(
        "/api/tasks", headers=owner_headers, json={"title": "   ", "priority": "urgent"}
    )
    task = client.post("/api/tasks", headers=owner_headers, json={"title": "Private task"})

    assert invalid_task.status_code == 422
    assert client.get(f"/api/tasks/{task.json()['id']}", headers=other_headers).status_code == 404
    assert client.get("/api/tasks", headers={}).status_code == 401


def test_health_checks_database_and_metrics_endpoint_is_available(client):
    health = client.get("/health")
    metrics = client.get("/metrics")

    assert health.status_code == 200
    assert health.json() == {"status": "ok", "database": "connected"}
    assert metrics.status_code == 200
    assert "http_requests_total" in metrics.text


def test_metrics_record_unmatched_status_without_unbounded_path_labels(client):
    missing_path = "/missing/unique-task-path"

    response = client.get(missing_path)
    metrics = client.get("/metrics").text

    assert response.status_code == 404
    assert 'http_requests_total{method="GET",path="unmatched",status="404"}' in metrics
    assert f'path="{missing_path}"' not in metrics
    assert 'http_request_duration_seconds_count{method="GET",path="unmatched"}' in metrics
