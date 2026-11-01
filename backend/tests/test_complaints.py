from fastapi import status


def test_submit_complaint(client, citizen_headers, test_category):
    payload = {
        "title": "Severe water leakage overflowing main street",
        "description": "Drinking water supply line cracked open near block A market causing flooding.",
        "location": "Block A Market Road",
        "category_id": test_category.id,
        "priority": "high",
    }
    response = client.post("/api/complaints", headers=citizen_headers, json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert "complaint_number" in data
    assert data["complaint_number"].startswith("GRV-")
    assert data["title"] == payload["title"]
    assert data["status"] in ("submitted", "ai_analysed")
    assert data["ai_analysis"] is not None


def test_complaints_role_based_filtering(
    client, citizen_headers, officer_headers, admin_headers, test_citizen, test_officer, test_category
):
    # Citizen submits complaint
    client.post(
        "/api/complaints",
        headers=citizen_headers,
        json={
            "title": "Citizen Complaint Road Issue",
            "description": "Major potholes causing daily accidents on school road.",
            "category_id": test_category.id,
            "priority": "medium",
        },
    )

    # Citizen list
    cit_resp = client.get("/api/complaints", headers=citizen_headers)
    assert cit_resp.status_code == status.HTTP_200_OK
    assert cit_resp.json()["total"] >= 1

    # Admin list
    admin_resp = client.get("/api/complaints", headers=admin_headers)
    assert admin_resp.status_code == status.HTTP_200_OK
    assert admin_resp.json()["total"] >= 1


def test_complaint_assignment_flow(
    client, admin_headers, citizen_headers, test_department, test_officer, test_category
):
    # Submit complaint
    create_resp = client.post(
        "/api/complaints",
        headers=citizen_headers,
        json={
            "title": "Broken pipe in residential sector",
            "description": "Water overflowing into basement garages continually.",
            "category_id": test_category.id,
            "priority": "high",
        },
    )
    complaint_id = create_resp.json()["id"]

    # Admin assigns to officer
    assign_payload = {
        "department_id": test_department.id,
        "assigned_officer_id": test_officer.id,
        "note": "Please prioritize site inspection today",
    }
    assign_resp = client.post(
        f"/api/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json=assign_payload,
    )
    assert assign_resp.status_code == status.HTTP_200_OK
    data = assign_resp.json()
    assert data["status"] == "assigned"
    assert data["department_id"] == test_department.id
    assert data["assigned_officer_id"] == test_officer.id


def test_status_update_and_history(
    client, admin_headers, officer_headers, citizen_headers, test_category, test_department, test_officer
):
    create_resp = client.post(
        "/api/complaints",
        headers=citizen_headers,
        json={
            "title": "Road depression after plumbing repair",
            "description": "Trench left unpaved causing heavy traffic slowdown.",
            "category_id": test_category.id,
        },
    )
    complaint_id = create_resp.json()["id"]

    client.post(
        f"/api/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"department_id": test_department.id, "assigned_officer_id": test_officer.id},
    )

    # Officer updates status to in_progress
    status_resp = client.post(
        f"/api/complaints/{complaint_id}/status",
        headers=officer_headers,
        json={"status": "in_progress", "note": "Technicians arrived on site"},
    )
    assert status_resp.status_code == status.HTTP_200_OK
    assert status_resp.json()["status"] == "in_progress"


def test_comments_internal_filtering(
    client, admin_headers, officer_headers, citizen_headers, test_category, test_department, test_officer
):
    create_resp = client.post(
        "/api/complaints",
        headers=citizen_headers,
        json={
            "title": "Broken street lamp near bus stop",
            "description": "Completely dark area causing safety issues at night.",
            "category_id": test_category.id,
        },
    )
    complaint_id = create_resp.json()["id"]
    client.post(
        f"/api/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"department_id": test_department.id, "assigned_officer_id": test_officer.id},
    )

    # Public comment by citizen
    client.post(
        f"/api/complaints/{complaint_id}/comments",
        headers=citizen_headers,
        json={"content": "Any update on when this will be checked?", "is_internal": False},
    )

    # Internal comment by officer
    client.post(
        f"/api/complaints/{complaint_id}/comments",
        headers=officer_headers,
        json={"content": "Internal: Parts requisition placed with vendor.", "is_internal": True},
    )

    # Citizen viewing comments should NOT see the internal comment
    cit_comments = client.get(f"/api/complaints/{complaint_id}/comments", headers=citizen_headers).json()
    assert len(cit_comments) == 1
    assert cit_comments[0]["content"] == "Any update on when this will be checked?"

    # Officer viewing comments should see BOTH comments
    off_comments = client.get(f"/api/complaints/{complaint_id}/comments", headers=officer_headers).json()
    assert len(off_comments) == 2


def test_feedback_submission_flow(
    client, admin_headers, citizen_headers, officer_headers, test_category, test_department, test_officer
):
    create_resp = client.post(
        "/api/complaints",
        headers=citizen_headers,
        json={
            "title": "Garbage pile near community hall",
            "description": "Debris left uncleared after public event.",
            "category_id": test_category.id,
        },
    )
    complaint_id = create_resp.json()["id"]
    client.post(
        f"/api/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"department_id": test_department.id, "assigned_officer_id": test_officer.id},
    )

    # Cannot submit feedback before resolved
    fb_early = client.post(
        f"/api/feedback?complaint_id={complaint_id}",
        headers=citizen_headers,
        json={"rating": 5, "comment": "Great work"},
    )
    assert fb_early.status_code == status.HTTP_400_BAD_REQUEST

    # Mark resolved
    client.post(
        f"/api/complaints/{complaint_id}/status",
        headers=officer_headers,
        json={"status": "resolved", "note": "Cleared completely"},
    )

    # Submit feedback
    fb_resp = client.post(
        f"/api/feedback?complaint_id={complaint_id}",
        headers=citizen_headers,
        json={"rating": 5, "comment": "Prompt service, thank you!"},
    )
    assert fb_resp.status_code == status.HTTP_201_CREATED
    assert fb_resp.json()["rating"] == 5
