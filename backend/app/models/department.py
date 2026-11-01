import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database import Base


class Department(Base):
    __tablename__ = "departments"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    name = Column(String(255), unique=True, index=True, nullable=False)
    code = Column(String(50), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    head_officer_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    sla_hours = Column(Integer, default=72, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    # Relationships
    head_officer = relationship("User", foreign_keys=[head_officer_id])
    officers = relationship(
        "User",
        back_populates="department",
        foreign_keys="User.department_id",
    )
    categories = relationship(
        "Category",
        back_populates="department",
        cascade="all, delete-orphan",
    )
    complaints = relationship(
        "Complaint",
        back_populates="department",
        foreign_keys="Complaint.department_id",
    )


class Category(Base):
    __tablename__ = "categories"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    name = Column(String(255), unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    department_id = Column(
        String(36),
        ForeignKey("departments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    # Relationships
    department = relationship("Department", back_populates="categories")
    complaints = relationship(
        "Complaint",
        back_populates="category",
        foreign_keys="Complaint.category_id",
    )
