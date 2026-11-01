import json
import uuid
from datetime import datetime
from typing import Any
from sqlalchemy import Column, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
        index=True,
    )
    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(100), nullable=False, index=True)
    entity_id = Column(String(100), nullable=True, index=True)
    _details = Column("details", Text, nullable=True)
    ip_address = Column(String(100), nullable=True)
    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
        index=True,
    )

    # Relationships
    user = relationship("User", back_populates="audit_logs", foreign_keys=[user_id])

    @property
    def details(self) -> Any:
        if not self._details:
            return None
        try:
            return json.loads(self._details)
        except Exception:
            return {"raw": self._details}

    @details.setter
    def details(self, val: Any) -> None:
        if val is None:
            self._details = None
        elif isinstance(val, (dict, list)):
            self._details = json.dumps(val)
        else:
            self._details = str(val)
