"""Initial relational schema for RoomMate AI v2.0

Revision ID: 0001_initial_schema
Revises: 
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _existing_tables() -> set[str]:
    bind = op.get_bind()
    return set(sa.inspect(bind).get_table_names())


def _existing_columns(table_name: str) -> set[str]:
    bind = op.get_bind()
    return {col["name"] for col in sa.inspect(bind).get_columns(table_name)}


def upgrade() -> None:
    tables = _existing_tables()

    if "households" not in tables:
        op.create_table(
            "households",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("name", sa.String(), nullable=False),
            sa.Column("address", sa.String(), nullable=False),
            sa.Column("invite_code", sa.String(), nullable=True),
            sa.Column("monthly_rent_cents", sa.Integer(), nullable=False),
            sa.Column("lease_start_date", sa.String(), nullable=True),
            sa.Column("lease_end_date", sa.String(), nullable=True),
            sa.Column("wifi_name", sa.String(), nullable=True),
            sa.Column("wifi_password", sa.String(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_households_id", "households", ["id"], unique=False)
        op.create_index("ix_households_invite_code", "households", ["invite_code"], unique=False)
    elif "invite_code" not in _existing_columns("households"):
        with op.batch_alter_table("households") as batch_op:
            batch_op.add_column(sa.Column("invite_code", sa.String(), nullable=True, server_default="FLAT-402X"))

    if "members" not in tables:
        op.create_table(
            "members",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("household_id", sa.String(), nullable=True),
            sa.Column("name", sa.String(), nullable=False),
            sa.Column("role", sa.String(), nullable=True),
            sa.Column("avatar", sa.String(), nullable=True),
            sa.Column("color", sa.String(), nullable=True),
            sa.Column("room", sa.String(), nullable=False),
            sa.Column("room_sqft", sa.Integer(), nullable=True),
            sa.Column("rent_share_percent", sa.Integer(), nullable=True),
            sa.Column("karma_points", sa.Integer(), nullable=True),
            sa.Column("avg_payment_delay_days", sa.Integer(), nullable=True),
            sa.Column("email", sa.String(), nullable=True),
            sa.Column("password_hash", sa.String(), nullable=True),
            sa.Column("phone", sa.String(), nullable=True),
            sa.Column("payment_handle", sa.String(), nullable=True),
            sa.Column("is_organiser", sa.Boolean(), nullable=True),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_members_id", "members", ["id"], unique=False)
        op.create_index("ix_members_email", "members", ["email"], unique=False)
    elif "password_hash" not in _existing_columns("members"):
        with op.batch_alter_table("members") as batch_op:
            batch_op.add_column(sa.Column("password_hash", sa.String(), nullable=True, server_default=""))

    if "bills" not in tables:
        op.create_table(
            "bills",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("household_id", sa.String(), nullable=True),
            sa.Column("title", sa.String(), nullable=False),
            sa.Column("category", sa.String(), nullable=False),
            sa.Column("amount_cents", sa.Integer(), nullable=False),
            sa.Column("due_date", sa.String(), nullable=False),
            sa.Column("status", sa.String(), nullable=True),
            sa.Column("paid_by_id", sa.String(), nullable=True),
            sa.Column("paid_at", sa.String(), nullable=True),
            sa.Column("split_rule", sa.String(), nullable=True),
            sa.Column("custom_shares", sa.JSON(), nullable=True),
            sa.Column("notes", sa.String(), nullable=True),
            sa.Column("is_recurring", sa.Boolean(), nullable=True),
            sa.Column("dispute_note", sa.String(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.Column("updated_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.ForeignKeyConstraint(["paid_by_id"], ["members.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_bills_id", "bills", ["id"], unique=False)

    if "expenses" not in tables:
        op.create_table(
            "expenses",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("household_id", sa.String(), nullable=True),
            sa.Column("title", sa.String(), nullable=False),
            sa.Column("category", sa.String(), nullable=False),
            sa.Column("amount_cents", sa.Integer(), nullable=False),
            sa.Column("paid_by_id", sa.String(), nullable=False),
            sa.Column("date", sa.String(), nullable=False),
            sa.Column("split_rule", sa.String(), nullable=True),
            sa.Column("split_with_ids", sa.JSON(), nullable=False),
            sa.Column("custom_weights", sa.JSON(), nullable=True),
            sa.Column("notes", sa.String(), nullable=True),
            sa.Column("dispute_note", sa.String(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.Column("updated_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.ForeignKeyConstraint(["paid_by_id"], ["members.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_expenses_id", "expenses", ["id"], unique=False)

    if "chores" not in tables:
        op.create_table(
            "chores",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("household_id", sa.String(), nullable=True),
            sa.Column("title", sa.String(), nullable=False),
            sa.Column("category", sa.String(), nullable=False),
            sa.Column("assigned_roommate_id", sa.String(), nullable=False),
            sa.Column("due_date", sa.String(), nullable=False),
            sa.Column("cadence", sa.String(), nullable=True),
            sa.Column("status", sa.String(), nullable=True),
            sa.Column("karma_points", sa.Integer(), nullable=True),
            sa.Column("description", sa.String(), nullable=True),
            sa.Column("completed_at", sa.String(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(["assigned_roommate_id"], ["members.id"]),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_chores_id", "chores", ["id"], unique=False)

    if "pantry_items" not in tables:
        op.create_table(
            "pantry_items",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("household_id", sa.String(), nullable=True),
            sa.Column("name", sa.String(), nullable=False),
            sa.Column("quantity", sa.String(), nullable=True),
            sa.Column("category", sa.String(), nullable=True),
            sa.Column("expires_on", sa.String(), nullable=False),
            sa.Column("purchased_by", sa.String(), nullable=True),
            sa.Column("shared", sa.Boolean(), nullable=True),
            sa.Column("status", sa.String(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(["household_id"], ["households.id"]),
            sa.ForeignKeyConstraint(["purchased_by"], ["members.id"]),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_pantry_items_id", "pantry_items", ["id"], unique=False)

    if "audit_logs" not in tables:
        op.create_table(
            "audit_logs",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("household_id", sa.String(), nullable=True),
            sa.Column("entity_type", sa.String(), nullable=False),
            sa.Column("entity_id", sa.String(), nullable=False),
            sa.Column("action", sa.String(), nullable=False),
            sa.Column("actor_id", sa.String(), nullable=True),
            sa.Column("actor_name", sa.String(), nullable=False),
            sa.Column("summary", sa.String(), nullable=False),
            sa.Column("previous_value", sa.JSON(), nullable=True),
            sa.Column("new_value", sa.JSON(), nullable=True),
            sa.Column("timestamp", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_audit_logs_id", "audit_logs", ["id"], unique=False)


def downgrade() -> None:
    for tbl in ("audit_logs", "pantry_items", "chores", "expenses", "bills", "members", "households"):
        if tbl in _existing_tables():
            op.drop_table(tbl)
