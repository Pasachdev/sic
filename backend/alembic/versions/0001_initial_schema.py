"""Create the initial GrievEase schema.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-11-01
"""

from alembic import op
from app.database import Base

# Ensure every mapped model has registered its tables before applying metadata.
from app.models import audit, complaint, department, feedback, notification, user  # noqa: F401

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Keep this historical revision limited to the original schema. New models
    # belong in later revisions, even when Alembic has imported them at runtime.
    original_tables = [
        table for table in Base.metadata.sorted_tables
        if table.name != "password_reset_challenges"
    ]
    Base.metadata.create_all(bind=op.get_bind(), tables=original_tables)


def downgrade() -> None:
    Base.metadata.drop_all(bind=op.get_bind())
