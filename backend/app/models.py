from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, JSON
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Household(Base):
    __tablename__ = "households"
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    address = Column(String, nullable=False)
    invite_code = Column(String, default="FLAT-402X", index=True)  # R1: Unique code to invite roommates
    monthly_rent_cents = Column(Integer, nullable=False)  # NR4 & Section 9.7: smallest currency unit
    lease_start_date = Column(String, default="2026-08-01")
    lease_end_date = Column(String, default="2027-07-31")
    wifi_name = Column(String, default="JioFiber_5G_Flat402")
    wifi_password = Column(String, default="lpu_ai_roommates_2026")


class Member(Base):
    __tablename__ = "members"
    id = Column(String, primary_key=True, index=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=True, default="house-101")
    name = Column(String, nullable=False)
    role = Column(String, default="Roommate")
    avatar = Column(String)
    color = Column(String, default="indigo")
    room = Column(String, nullable=False, default="Standard Room")
    room_sqft = Column(Integer, default=175)
    rent_share_percent = Column(Integer, default=25)      # Weight w_i in Section 9.7
    karma_points = Column(Integer, default=100)
    avg_payment_delay_days = Column(Integer, default=0)   # Used for behaviour-aware reminders (R6)
    email = Column(String, index=True)
    password_hash = Column(String, default="lpu2026")     # NR2: Sign-in credential hash
    phone = Column(String)
    payment_handle = Column(String)
    is_organiser = Column(Boolean, default=False)         # Section 8: Household organiser role


class Bill(Base):
    __tablename__ = "bills"
    id = Column(String, primary_key=True, index=True)
    household_id = Column(String, ForeignKey("households.id"), default="house-101")
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    amount_cents = Column(Integer, nullable=False)        # NR4: Exact integer cents
    due_date = Column(String, nullable=False)
    status = Column(String, default="pending")            # paid | pending | overdue
    paid_by_id = Column(String, ForeignKey("members.id"), nullable=True)
    paid_at = Column(String, nullable=True)
    split_rule = Column(String, default="equal")          # equal | percentage | custom
    custom_shares = Column(JSON, nullable=True)           # e.g. {"rm-1": 896, ...}
    notes = Column(String, nullable=True)
    is_recurring = Column(Boolean, default=True)
    dispute_note = Column(String, nullable=True)          # Section 10.3: Dispute / comment on entry
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)


class Expense(Base):
    __tablename__ = "expenses"
    id = Column(String, primary_key=True, index=True)
    household_id = Column(String, ForeignKey("households.id"), default="house-101")
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    amount_cents = Column(Integer, nullable=False)        # NR4: Exact integer cents
    paid_by_id = Column(String, ForeignKey("members.id"), nullable=False)
    date = Column(String, nullable=False)
    split_rule = Column(String, default="equal")          # equal | percentage | custom
    split_with_ids = Column(JSON, nullable=False)         # ["rm-1", "rm-2", ...]
    custom_weights = Column(JSON, nullable=True)          # {"rm-1": 40, "rm-2": 60}
    notes = Column(String, nullable=True)
    dispute_note = Column(String, nullable=True)          # Section 10.3: Dispute / comment on entry
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)


class Chore(Base):
    __tablename__ = "chores"
    id = Column(String, primary_key=True, index=True)
    household_id = Column(String, ForeignKey("households.id"), default="house-101")
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    assigned_roommate_id = Column(String, ForeignKey("members.id"), nullable=False)
    due_date = Column(String, nullable=False)
    cadence = Column(String, default="Weekly")
    status = Column(String, default="pending")            # pending | completed
    karma_points = Column(Integer, default=15)
    description = Column(String, nullable=True)
    completed_at = Column(String, nullable=True)
    created_at = Column(DateTime, default=utc_now)


class PantryItem(Base):
    __tablename__ = "pantry_items"
    id = Column(String, primary_key=True, index=True)
    household_id = Column(String, ForeignKey("households.id"), default="house-101")
    name = Column(String, nullable=False)
    quantity = Column(String, default="1 item")
    category = Column(String, default="Produce")
    expires_on = Column(String, nullable=False)
    purchased_by = Column(String, ForeignKey("members.id"), nullable=True)
    shared = Column(Boolean, default=True)
    status = Column(String, default="active")             # active | consumed
    created_at = Column(DateTime, default=utc_now)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(String, primary_key=True, index=True)
    household_id = Column(String, default="house-101")
    entity_type = Column(String, nullable=False)          # Bill | Expense | Chore | Settlement | Household
    entity_id = Column(String, nullable=False)
    action = Column(String, nullable=False)               # CREATED | UPDATED | DELETED | PAID | SETTLED | DISPUTED | ROTATED
    actor_id = Column(String, nullable=True)
    actor_name = Column(String, nullable=False)
    summary = Column(String, nullable=False)
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=utc_now)         # NR6: Traceable timestamps on all key actions
