from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from app.config import settings

# Configure SQLite or other databases appropriately
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args["check_same_thread"] = False

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields an independent database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables() -> None:
    """Create all database tables defined in the SQLAlchemy models."""
    # Import all models to ensure they are registered with Base.metadata
    from app.models.user import User  # noqa: F401
    from app.models.department import Department, Category  # noqa: F401
    from app.models.complaint import (  # noqa: F401
        Complaint,
        AIAnalysis,
        ComplaintAttachment,
        ComplaintTag,
        ComplaintStatusHistory,
        ComplaintComment,
        ComplaintAssignment,
    )
    from app.models.notification import Notification  # noqa: F401
    from app.models.feedback import Feedback  # noqa: F401
    from app.models.audit import AuditLog  # noqa: F401
    from app.models.password_reset import PasswordResetChallenge  # noqa: F401

    Base.metadata.create_all(bind=engine)
