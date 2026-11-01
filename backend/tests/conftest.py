import os
import sys
import pytest
from typing import Generator
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Ensure app is discoverable on python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app
from app.database import Base, get_db
from app.models.user import User, UserRole
from app.models.department import Department, Category
from app.services.auth_service import get_password_hash, create_access_token

# In-memory SQLite engine for rapid, isolated testing
TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session", autouse=True)
def prepare_test_db():
    """Ensure database schema is created and destroyed cleanly."""
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def db_session() -> Generator:
    """Provide a transactional database session per test with automatic rollback."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(db_session) -> Generator:
    """TestClient that overrides get_db dependency with test session."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def test_department(db_session) -> Department:
    """Fixture providing a test municipal department."""
    dept = Department(
        name="Water Department",
        code="WTR",
        description="Water supply and distribution",
        sla_hours=48,
        is_active=True,
    )
    db_session.add(dept)
    db_session.commit()
    db_session.refresh(dept)
    return dept


@pytest.fixture
def test_category(db_session, test_department) -> Category:
    """Fixture providing a test category."""
    cat = Category(
        name="Pipe Leakage",
        description="Water main leaks",
        department_id=test_department.id,
        is_active=True,
    )
    db_session.add(cat)
    db_session.commit()
    db_session.refresh(cat)
    return cat


@pytest.fixture
def test_admin(db_session) -> User:
    """Fixture providing an administrator user."""
    admin = User(
        email="test_admin@grievease.gov",
        full_name="Admin Test",
        password_hash=get_password_hash("AdminPass123!"),
        role=UserRole.admin,
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


@pytest.fixture
def test_officer(db_session, test_department) -> User:
    """Fixture providing a department officer user."""
    officer = User(
        email="test_officer@grievease.gov",
        full_name="Officer Test",
        password_hash=get_password_hash("OfficerPass123!"),
        role=UserRole.officer,
        department_id=test_department.id,
        is_active=True,
    )
    db_session.add(officer)
    db_session.commit()
    db_session.refresh(officer)
    return officer


@pytest.fixture
def test_citizen(db_session) -> User:
    """Fixture providing a citizen user."""
    citizen = User(
        email="test_citizen@example.com",
        full_name="Citizen Test",
        phone="+91-9988776655",
        password_hash=get_password_hash("CitizenPass123!"),
        role=UserRole.citizen,
        is_active=True,
    )
    db_session.add(citizen)
    db_session.commit()
    db_session.refresh(citizen)
    return citizen


@pytest.fixture
def admin_headers(test_admin) -> dict:
    token = create_access_token({"sub": test_admin.id, "role": test_admin.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def officer_headers(test_officer) -> dict:
    token = create_access_token({"sub": test_officer.id, "role": test_officer.role.value})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def citizen_headers(test_citizen) -> dict:
    token = create_access_token({"sub": test_citizen.id, "role": test_citizen.role.value})
    return {"Authorization": f"Bearer {token}"}
