from fastapi import status
from app.ai.pipeline import analyze_complaint
from app.models.complaint import ComplaintPriority


def test_ai_pipeline_critical_classification():
    res = analyze_complaint(
        title="Emergency main pipeline burst flooding main road",
        description="Massive high pressure water pipe burst endangering motorists and houses.",
    )
    assert res["suggested_priority"] in (ComplaintPriority.critical, ComplaintPriority.high)
    assert "Water" in res["suggested_department"]
    assert 0 <= res["confidence_score"] <= 1
    assert "category_reasoning" in res["reasoning"]
    assert len(res["keywords"]) > 0


def test_ai_analysis_endpoint_and_override(
    client, citizen_headers, admin_headers, test_category
):
    # Submit complaint triggering AI
    create_resp = client.post(
        "/api/complaints",
        headers=citizen_headers,
        json={
            "title": "Unlit dark street corner near pharmacy",
            "description": "Street lamps are defective and unlit for three weeks.",
            "category_id": test_category.id,
            "priority": "low",
        },
    )
    complaint_id = create_resp.json()["id"]

    # Fetch AI analysis
    ai_resp = client.get(
        f"/api/complaints/{complaint_id}/ai-analysis",
        headers=citizen_headers,
    )
    assert ai_resp.status_code == status.HTTP_200_OK
    ai_data = ai_resp.json()
    assert "suggested_priority" in ai_data
    assert ai_data["is_overridden"] is False

    # Admin overrides AI analysis
    override_payload = {
        "priority": "critical",
        "override_reason": "High security alert zone requires immediate attention.",
    }
    override_resp = client.put(
        f"/api/complaints/{complaint_id}/ai-override",
        headers=admin_headers,
        json=override_payload,
    )
    assert override_resp.status_code == status.HTTP_200_OK
    assert override_resp.json()["priority"] == "critical"

    # Verify AI record is flagged overridden
    updated_ai_resp = client.get(
        f"/api/complaints/{complaint_id}/ai-analysis",
        headers=admin_headers,
    )
    assert updated_ai_resp.json()["is_overridden"] is True
    assert updated_ai_resp.json()["override_reason"] == override_payload["override_reason"]
