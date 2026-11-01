import enum
import json
import uuid
from datetime import datetime
from typing import Any, List, Optional
from sqlalchemy import (
    Column,
    String,
    Boolean,
    DateTime,
    Float,
    Integer,
    Text,
    Enum,
    ForeignKey,
    Index,
)
from sqlalchemy.orm import relationship

from app.database import Base


class ComplaintPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"


class ComplaintStatus(str, enum.Enum):
    submitted = "submitted"
    ai_analysed = "ai_analysed"
    under_review = "under_review"
    assigned = "assigned"
    in_progress = "in_progress"
    awaiting_citizen_response = "awaiting_citizen_response"
    escalated = "escalated"
    resolved = "resolved"
    closed = "closed"
    reopened = "reopened"
    rejected = "rejected"


class SentimentType(str, enum.Enum):
    positive = "positive"
    neutral = "neutral"
    negative = "negative"
    urgent = "urgent"


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_number = Column(String(50), unique=True, index=True, nullable=False)
    citizen_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    location = Column(String(255), nullable=True)

    category_id = Column(
        String(36),
        ForeignKey("categories.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    ai_category_id = Column(
        String(36),
        ForeignKey("categories.id", ondelete="SET NULL"),
        nullable=True,
    )

    priority = Column(
        Enum(ComplaintPriority),
        default=ComplaintPriority.medium,
        nullable=False,
        index=True,
    )
    ai_priority = Column(
        Enum(ComplaintPriority),
        nullable=True,
    )

    status = Column(
        Enum(ComplaintStatus),
        default=ComplaintStatus.submitted,
        nullable=False,
        index=True,
    )

    department_id = Column(
        String(36),
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    assigned_officer_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    is_escalated = Column(Boolean, default=False, nullable=False)
    escalation_reason = Column(Text, nullable=True)
    rejection_reason = Column(Text, nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
        index=True,
    )
    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False,
    )

    # Relationships
    citizen = relationship(
        "User",
        back_populates="complaints",
        foreign_keys=[citizen_id],
    )
    category = relationship(
        "Category",
        back_populates="complaints",
        foreign_keys=[category_id],
    )
    ai_category = relationship(
        "Category",
        foreign_keys=[ai_category_id],
    )
    department = relationship(
        "Department",
        back_populates="complaints",
        foreign_keys=[department_id],
    )
    assigned_officer = relationship(
        "User",
        back_populates="assigned_complaints",
        foreign_keys=[assigned_officer_id],
    )
    attachments = relationship(
        "ComplaintAttachment",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintAttachment.created_at",
    )
    tags = relationship(
        "ComplaintTag",
        back_populates="complaint",
        cascade="all, delete-orphan",
    )
    status_history = relationship(
        "ComplaintStatusHistory",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintStatusHistory.created_at",
    )
    comments = relationship(
        "ComplaintComment",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintComment.created_at",
    )
    assignments = relationship(
        "ComplaintAssignment",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintAssignment.created_at",
    )
    ai_analysis = relationship(
        "AIAnalysis",
        back_populates="complaint",
        uselist=False,
        cascade="all, delete-orphan",
    )
    feedback = relationship(
        "Feedback",
        back_populates="complaint",
        uselist=False,
        cascade="all, delete-orphan",
    )


class AIAnalysis(Base):
    __tablename__ = "ai_analyses"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_id = Column(
        String(36),
        ForeignKey("complaints.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    suggested_category = Column(String(255), nullable=True)
    suggested_department = Column(String(255), nullable=True)
    suggested_priority = Column(Enum(ComplaintPriority), nullable=True)
    sentiment = Column(Enum(SentimentType), nullable=True)

    _keywords = Column("keywords", Text, nullable=True)
    summary = Column(Text, nullable=True)
    confidence_score = Column(Float, nullable=True)
    _reasoning = Column("reasoning", Text, nullable=True)

    model_version = Column(String(50), default="1.0.0", nullable=True)
    is_overridden = Column(Boolean, default=False, nullable=False)
    override_reason = Column(Text, nullable=True)
    overridden_by_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    overridden_at = Column(DateTime, nullable=True)
    fallback_used = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    complaint = relationship("Complaint", back_populates="ai_analysis")
    overridden_by = relationship("User", foreign_keys=[overridden_by_id])

    @property
    def keywords(self) -> List[str]:
        if not self._keywords:
            return []
        try:
            return json.loads(self._keywords)
        except Exception:
            return [k.strip() for k in self._keywords.split(",") if k.strip()]

    @keywords.setter
    def keywords(self, val: Any) -> None:
        if val is None:
            self._keywords = None
        elif isinstance(val, (list, dict)):
            self._keywords = json.dumps(val)
        else:
            self._keywords = str(val)

    @property
    def reasoning(self) -> Any:
        if not self._reasoning:
            return {}
        try:
            return json.loads(self._reasoning)
        except Exception:
            return {"text": self._reasoning}

    @reasoning.setter
    def reasoning(self, val: Any) -> None:
        if val is None:
            self._reasoning = None
        elif isinstance(val, (list, dict)):
            self._reasoning = json.dumps(val)
        else:
            self._reasoning = str(val)


class ComplaintAttachment(Base):
    __tablename__ = "complaint_attachments"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_id = Column(
        String(36),
        ForeignKey("complaints.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    uploaded_by_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    complaint = relationship("Complaint", back_populates="attachments")
    uploaded_by = relationship("User", foreign_keys=[uploaded_by_id])


class ComplaintTag(Base):
    __tablename__ = "complaint_tags"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_id = Column(
        String(36),
        ForeignKey("complaints.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    tag = Column(String(100), nullable=False, index=True)

    # Relationships
    complaint = relationship("Complaint", back_populates="tags")


class ComplaintStatusHistory(Base):
    __tablename__ = "complaint_status_histories"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_id = Column(
        String(36),
        ForeignKey("complaints.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    from_status = Column(Enum(ComplaintStatus), nullable=True)
    to_status = Column(Enum(ComplaintStatus), nullable=False)
    changed_by_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    complaint = relationship("Complaint", back_populates="status_history")
    changed_by = relationship("User", foreign_keys=[changed_by_id])


class ComplaintComment(Base):
    __tablename__ = "complaint_comments"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_id = Column(
        String(36),
        ForeignKey("complaints.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    content = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    complaint = relationship("Complaint", back_populates="comments")
    author = relationship("User", foreign_keys=[author_id])


class ComplaintAssignment(Base):
    __tablename__ = "complaint_assignments"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    complaint_id = Column(
        String(36),
        ForeignKey("complaints.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    officer_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    assigned_by_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    department_id = Column(
        String(36),
        ForeignKey("departments.id", ondelete="CASCADE"),
        nullable=False,
    )
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    complaint = relationship("Complaint", back_populates="assignments")
    officer = relationship("User", foreign_keys=[officer_id])
    assigned_by = relationship("User", foreign_keys=[assigned_by_id])
    department = relationship("Department", foreign_keys=[department_id])
