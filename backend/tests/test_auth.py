from fastapi import status


def test_register_citizen_success(client):
    payload = {
        "email": "newcitizen@example.com",
        "full_name": "New Registered Citizen",
        "phone": "+91-9123456789",
        "password": "SecurePassword123!",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == status.HTTP_201_CREATED
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "newcitizen@example.com"
    assert data["user"]["role"] == "citizen"


def test_register_duplicate_email(client, test_citizen):
    payload = {
        "email": test_citizen.email,
        "full_name": "Another Person",
        "password": "SecurePassword123!",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "already exists" in response.json()["detail"]


def test_login_success(client, test_citizen):
    form_data = {
        "username": test_citizen.email,
        "password": "CitizenPass123!",
    }
    response = client.post("/api/auth/login", data=form_data)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["id"] == test_citizen.id


def test_login_wrong_password(client, test_citizen):
    form_data = {
        "username": test_citizen.email,
        "password": "WrongPassword!",
    }
    response = client.post("/api/auth/login", data=form_data)
    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert "Incorrect email or password" in response.json()["detail"]


def test_refresh_token_cycle(client, test_citizen):
    # First login to get refresh token
    login_resp = client.post(
        "/api/auth/login",
        data={"username": test_citizen.email, "password": "CitizenPass123!"},
    )
    refresh_token = login_resp.json()["refresh_token"]

    # Request new access token
    refresh_resp = client.post(
        "/api/auth/refresh",
        json={"refresh_token": refresh_token},
    )
    assert refresh_resp.status_code == status.HTTP_200_OK
    data = refresh_resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"


def test_get_current_user_profile(client, citizen_headers, test_citizen):
    response = client.get("/api/auth/me", headers=citizen_headers)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["id"] == test_citizen.id
    assert data["email"] == test_citizen.email


def test_update_current_user_profile(client, citizen_headers):
    payload = {
        "full_name": "Citizen Updated Name",
        "phone": "+91-9999999999",
    }
    response = client.put("/api/auth/me", headers=citizen_headers, json=payload)
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    assert data["full_name"] == "Citizen Updated Name"
    assert data["phone"] == "+91-9999999999"


def test_change_password_success(client, citizen_headers, test_citizen):
    payload = {
        "current_password": "CitizenPass123!",
        "new_password": "BrandNewPassword123!",
    }
    response = client.put("/api/auth/me/password", headers=citizen_headers, json=payload)
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["message"] == "Password changed successfully"

    # Verify login with new password
    login_resp = client.post(
        "/api/auth/login",
        data={"username": test_citizen.email, "password": "BrandNewPassword123!"},
    )
    assert login_resp.status_code == status.HTTP_200_OK


def test_change_password_invalid_current(client, citizen_headers):
    payload = {
        "current_password": "TotallyWrongPassword!",
        "new_password": "BrandNewPassword123!",
    }
    response = client.put("/api/auth/me/password", headers=citizen_headers, json=payload)
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Current password is incorrect" in response.json()["detail"]
