from fastapi import status
import pytest
from app.models.password_reset import PasswordResetChallenge


@pytest.mark.parametrize("lookup_field", ["email", "name", "username", "phone"])
def test_password_reset_otp_flow(client, test_citizen, monkeypatch, lookup_field):
    delivered = {}

    def capture_otp(channel, recipient, otp, challenge_id):
        delivered.update(channel=channel, recipient=recipient, otp=otp, challenge_id=challenge_id)

    monkeypatch.setattr("app.routers.auth.send_password_reset_otp", capture_otp)

    request = client.post(
        "/api/auth/password-reset/request",
        json={"contact": {
            "email": test_citizen.email,
            "name": test_citizen.full_name,
            "username": test_citizen.email.split("@", 1)[0],
            "phone": test_citizen.phone,
        }[lookup_field]},
    )
    assert request.status_code == status.HTTP_200_OK
    assert "otp" not in request.json()
    if lookup_field == "phone":
        assert delivered["channel"] == "phone"
        assert delivered["recipient"] == "+919988776655"
    else:
        assert delivered["channel"] == "email"
        assert delivered["recipient"] == test_citizen.email
    assert delivered["challenge_id"] == request.json()["challenge_id"]

    challenge_id = request.json()["challenge_id"]
    verify = client.post(
        "/api/auth/password-reset/verify",
        json={"challenge_id": challenge_id, "otp": delivered["otp"]},
    )
    assert verify.status_code == status.HTTP_200_OK

    complete = client.post(
        "/api/auth/password-reset/complete",
        json={"challenge_id": challenge_id, "new_password": "RecoveredPass123!"},
    )
    assert complete.status_code == status.HTTP_200_OK

    old_password_login = client.post(
        "/api/auth/login",
        data={"username": test_citizen.email, "password": "CitizenPass123!"},
    )
    new_password_login = client.post(
        "/api/auth/login",
        data={"username": test_citizen.email, "password": "RecoveredPass123!"},
    )
    assert old_password_login.status_code == status.HTTP_401_UNAUTHORIZED
    assert new_password_login.status_code == status.HTTP_200_OK


def test_password_reset_unknown_contact_does_not_create_challenge_or_send(client, db_session, monkeypatch):
    delivered = []
    monkeypatch.setattr(
        "app.routers.auth.send_password_reset_otp",
        lambda *args: delivered.append(args),
    )

    response = client.post(
        "/api/auth/password-reset/request",
        json={"contact": "not-a-user@example.com"},
    )
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert "No active account matches" in response.json()["detail"]
    assert "challenge_id" not in response.json()
    assert delivered == []
    assert db_session.query(PasswordResetChallenge).count() == 0


def test_password_reset_unregistered_phone_does_not_create_challenge_or_send(client, db_session, monkeypatch):
    delivered = []
    monkeypatch.setattr(
        "app.routers.auth.send_password_reset_otp",
        lambda *args: delivered.append(args),
    )

    response = client.post(
        "/api/auth/password-reset/request",
        json={"contact": "+1 (202) 555-0199"},
    )
    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert "challenge_id" not in response.json()
    assert delivered == []
    assert db_session.query(PasswordResetChallenge).count() == 0
