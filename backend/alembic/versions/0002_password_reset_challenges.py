"""Add one-time password reset challenges.

Revision ID: 0002_password_reset_challenges
Revises: 0001_initial_schema
Create Date: 2026-11-01
"""

from alembic import op
import sqlalchemy as sa


revision = "0002_password_reset_challenges"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if not inspector.has_table("password_reset_challenges"):
        op.create_table(
            "password_reset_challenges",
            sa.Column("id", sa.String(length=36), nullable=False),
            sa.Column("user_id", sa.String(length=36), nullable=True),
            sa.Column("contact_hash", sa.String(length=64), nullable=False),
            sa.Column("channel", sa.String(length=10), nullable=False),
            sa.Column("otp_hash", sa.String(length=64), nullable=False),
            sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.DateTime(), nullable=False),
            sa.Column("expires_at", sa.DateTime(), nullable=False),
            sa.Column("verified_at", sa.DateTime(), nullable=True),
            sa.Column("consumed_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )

    existing_indexes = {index["name"] for index in sa.inspect(bind).get_indexes("password_reset_challenges")}
    indexes = (
        ("ix_password_reset_challenges_user_id", ["user_id"]),
        ("ix_password_reset_challenges_contact_hash", ["contact_hash"]),
        ("ix_password_reset_contact_created", ["contact_hash", "created_at"]),
    )
    for name, columns in indexes:
        if name not in existing_indexes:
            op.create_index(name, "password_reset_challenges", columns)


def downgrade() -> None:
    if sa.inspect(op.get_bind()).has_table("password_reset_challenges"):
        op.drop_table("password_reset_challenges")
