"""
Seeds the relational database with Indian household & LPU team data in Indian Rupees (₹ INR / integer paise).
"""

import hashlib
from sqlalchemy.orm import Session
from .models import Household, Member, Bill, Expense, Chore, PantryItem, AuditLog


def hash_password(raw_password: str) -> str:
    return hashlib.sha256(raw_password.encode("utf-8")).hexdigest()


def get_default_pantry_items():
    return [
        PantryItem(
            id="pantry-1",
            household_id="house-101",
            name="Amul Gold Full Cream Milk (2L)",
            quantity="1.2L left",
            purchased_by="rm-5",
            expires_on="2026-11-06",
            category="Dairy",
            shared=True,
            status="active",
        ),
        PantryItem(
            id="pantry-2",
            household_id="house-101",
            name="Fresh Malai Paneer Block (400g)",
            quantity="250g remaining",
            purchased_by="rm-3",
            expires_on="2026-11-07",
            category="Dairy & Eggs",
            shared=True,
            status="active",
        ),
        PantryItem(
            id="pantry-3",
            household_id="house-101",
            name="Fresh Palak (Spinach) & Methi Bundle",
            quantity="2 bunches (unopened)",
            purchased_by="rm-1",
            expires_on="2026-11-05",
            category="Produce",
            shared=True,
            status="active",
        ),
        PantryItem(
            id="pantry-4",
            household_id="house-101",
            name="Brown Bread & Pav Pack",
            quantity="8 slices left",
            purchased_by="rm-2",
            expires_on="2026-11-08",
            category="Bakery",
            shared=True,
            status="active",
        ),
        PantryItem(
            id="pantry-5",
            household_id="house-101",
            name="Mother Dairy Classic Dahi (Curd 1kg)",
            quantity="600g tub left",
            purchased_by="rm-4",
            expires_on="2026-11-10",
            category="Dairy",
            shared=True,
            status="active",
        ),
        PantryItem(
            id="pantry-6",
            household_id="house-101",
            name="Ripe Tomatoes, Green Chillies & Ginger",
            quantity="1.2 kg basket",
            purchased_by="rm-2",
            expires_on="2026-11-06",
            category="Produce",
            shared=True,
            status="active",
        ),
    ]


def seed_database(db: Session, force_reset: bool = False):
    default_pw = hash_password("lpu2026")

    if force_reset:
        db.query(AuditLog).delete()
        db.query(PantryItem).delete()
        db.query(Chore).delete()
        db.query(Expense).delete()
        db.query(Bill).delete()
        db.query(Member).delete()
        db.query(Household).delete()
        db.commit()

    existing = db.query(Household).filter(Household.id == "house-101").first()
    if existing is not None and "Shanti Niketan" in (existing.name or ""):
        if not existing.invite_code:
            existing.invite_code = "FLAT-402X"
        for m in db.query(Member).filter(Member.household_id == "house-101").all():
            if not m.password_hash or len(m.password_hash) < 32:
                m.password_hash = default_pw
        if db.query(PantryItem).filter(PantryItem.household_id == "house-101").count() == 0:
            db.add_all(get_default_pantry_items())
        db.commit()
        return
    elif existing is not None:
        # Upgrade legacy USD seed to Indian INR seed automatically
        db.query(AuditLog).delete()
        db.query(PantryItem).delete()
        db.query(Chore).delete()
        db.query(Expense).delete()
        db.query(Bill).delete()
        db.query(Member).delete()
        db.query(Household).delete()
        db.commit()

    household = Household(
        id="house-101",
        name="Shanti Niketan Residency • Flat 402",
        address="Law Gate, Phagwara, Jalandhar, Punjab 144411",
        invite_code="FLAT-402X",
        monthly_rent_cents=3000000,  # ₹30,000.00 stored in integer paise
        lease_start_date="2026-08-01",
        lease_end_date="2027-07-31",
        wifi_name="JioFiber_5G_Flat402",
        wifi_password="lpu_ai_roommates_2026",
    )
    db.add(household)
    db.flush()

    members = [
        Member(
            id="rm-1",
            household_id="house-101",
            name="Aditya Kumar Mishra",
            role="Household Organiser • AI & ML Lead",
            avatar="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
            color="indigo",
            room="Master Suite (Attached Bath)",
            room_sqft=220,
            rent_share_percent=24,
            karma_points=145,
            avg_payment_delay_days=0,
            email="aditya.12502927@lpu.in",
            phone="+91 98765 43210",
            payment_handle="aditya@okaxis",
            is_organiser=True,
        ),
        Member(
            id="rm-2",
            household_id="house-101",
            name="Yuvraj Singh",
            role="Algorithms & Forecasting Researcher",
            avatar="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            color="emerald",
            room="Bedroom 2 (Balcony View)",
            room_sqft=190,
            rent_share_percent=20,
            karma_points=130,
            avg_payment_delay_days=3,
            email="yuvraj.12521944@lpu.in",
            phone="+91 98765 43211",
            payment_handle="yuvraj@ybl",
            is_organiser=False,
        ),
        Member(
            id="rm-3",
            household_id="house-101",
            name="Mohit Raj Gupta",
            role="System Architect & Chores Lead",
            avatar="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
            color="amber",
            room="Bedroom 3 (Corner Window)",
            room_sqft=175,
            rent_share_percent=19,
            karma_points=120,
            avg_payment_delay_days=1,
            email="mohit.12523552@lpu.in",
            phone="+91 98765 43212",
            payment_handle="mohit@paytm",
            is_organiser=False,
        ),
        Member(
            id="rm-4",
            household_id="house-101",
            name="Vaibhav Chandra",
            role="Full-Stack & Database Engineer",
            avatar="https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
            color="purple",
            room="Bedroom 4 (East Facing)",
            room_sqft=175,
            rent_share_percent=19,
            karma_points=135,
            avg_payment_delay_days=-2,
            email="vaibhav.12525055@lpu.in",
            phone="+91 98765 43213",
            payment_handle="vaibhav@oksbi",
            is_organiser=False,
        ),
        Member(
            id="rm-5",
            household_id="house-101",
            name="Hiten Agarwal",
            role="Analytics & SDG Sustainability Lead",
            avatar="https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
            color="cyan",
            room="Bedroom 5 (Study Alcove)",
            room_sqft=165,
            rent_share_percent=18,
            karma_points=150,
            avg_payment_delay_days=-1,
            email="hiten.12524549@lpu.in",
            phone="+91 98765 43214",
            payment_handle="hiten@okicici",
            is_organiser=False,
        ),
    ]
    for m in members:
        m.password_hash = default_pw
    db.add_all(members)
    db.flush()

    bills = [
        Bill(
            id="bill-1",
            title="Monthly Flat Rent (November 2026)",
            category="Rent",
            amount_cents=3000000,
            due_date="2026-11-01",
            status="paid",
            paid_by_id="rm-1",
            split_rule="percentage",
            custom_shares={"rm-1": 7200, "rm-2": 6000, "rm-3": 5700, "rm-4": 5700, "rm-5": 5400},
            notes="NEFT / UPI transfer to Landlord Sharma Ji.",
            is_recurring=True,
        ),
        Bill(
            id="bill-2",
            title="PSPCL Electricity & Power Bill",
            category="Electricity",
            amount_cents=485000,
            due_date="2026-11-08",
            status="pending",
            paid_by_id=None,
            split_rule="equal",
            notes="Geyser and room heater load increased during November cold wave.",
            is_recurring=True,
        ),
        Bill(
            id="bill-3",
            title="JioFiber Gigabit Broadband (300 Mbps)",
            category="Internet",
            amount_cents=117800,
            due_date="2026-11-15",
            status="paid",
            paid_by_id="rm-3",
            split_rule="equal",
            notes="Auto-debited via Mohit's UPI Autopay on the 1st.",
            is_recurring=True,
        ),
        Bill(
            id="bill-4",
            title="Municipal Water & RO Maintenance",
            category="Water",
            amount_cents=85000,
            due_date="2026-11-12",
            status="pending",
            paid_by_id=None,
            split_rule="equal",
            notes="Bimonthly society water & Kent RO filter service.",
            is_recurring=True,
        ),
        Bill(
            id="bill-5",
            title="Indane LPG Cylinder Refill & Piped Gas",
            category="Gas",
            amount_cents=112000,
            due_date="2026-11-02",
            status="overdue",
            paid_by_id=None,
            split_rule="equal",
            notes="Booking overdue by 2 days! Settle immediately to avoid late charges.",
            is_recurring=True,
        ),
        Bill(
            id="bill-6",
            title="Society Maintenance & Swachh Waste Collection",
            category="Trash",
            amount_cents=150000,
            due_date="2026-11-20",
            status="paid",
            paid_by_id="rm-4",
            split_rule="equal",
            notes="Paid at RWA society office by Vaibhav.",
            is_recurring=True,
        ),
    ]
    db.add_all(bills)

    expenses = [
        Expense(
            id="exp-1",
            title="Reliance Smart Bazaar Monthly Ration & Groceries",
            category="Groceries",
            amount_cents=345000,
            paid_by_id="rm-5",
            date="2026-11-02",
            split_rule="equal",
            split_with_ids=["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
            notes="Aashirvaad Atta 10kg, Basmati Rice, Toor Dal, Amul Ghee, Tata Tea & spices.",
        ),
        Expense(
            id="exp-2",
            title="DMart Cleaning & Kitchen Supplies",
            category="Household",
            amount_cents=124000,
            paid_by_id="rm-1",
            date="2026-11-01",
            split_rule="equal",
            split_with_ids=["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
            notes="Vim liquid, Lizol floor cleaner, Surf Excel 2kg, garbage bags & scrubbers.",
        ),
        Expense(
            id="exp-3",
            title="Shared Study Hall Wipro LED Lamp & Extension Board",
            category="Furniture",
            amount_cents=215000,
            paid_by_id="rm-2",
            date="2026-10-28",
            split_rule="equal",
            split_with_ids=["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
            notes="Ordered via Amazon for project late-night coding sessions.",
        ),
        Expense(
            id="exp-4",
            title="Blinkit Fresh Dairy, Paneer & Vegetables",
            category="Groceries",
            amount_cents=89000,
            paid_by_id="rm-3",
            date="2026-11-03",
            split_rule="equal",
            split_with_ids=["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
            notes="Amul Taaza milk, fresh malai paneer, onions, tomatoes & coriander.",
        ),
        Expense(
            id="exp-5",
            title="Geyser Thermostat & RO Filter Candle Replacement",
            category="Maintenance",
            amount_cents=165000,
            paid_by_id="rm-4",
            date="2026-10-25",
            split_rule="equal",
            split_with_ids=["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
            notes="Urban Company technician visit charge + spare parts.",
        ),
    ]
    db.add_all(expenses)

    chores = [
        Chore(
            id="chore-1",
            title="Kitchen Platform, Gas Stove & Chimney Deep Clean",
            category="Kitchen",
            assigned_roommate_id="rm-2",
            due_date="2026-11-07",
            cadence="Weekly",
            status="pending",
            karma_points=20,
            description="Degrease 3-burner gas stove, wipe granite counter, and clean sink strainer.",
        ),
        Chore(
            id="chore-2",
            title="Segregate Wet/Dry Waste & Hand Over to Municipal Van",
            category="General",
            assigned_roommate_id="rm-3",
            due_date="2026-11-05",
            cadence="Daily",
            status="pending",
            karma_points=15,
            description="Empty green & blue dustbins before the 8:00 AM Swachh Bharat collection van arrives.",
        ),
        Chore(
            id="chore-3",
            title="Common Washroom & Geyser Area Sanitization",
            category="Bathroom",
            assigned_roommate_id="rm-1",
            due_date="2026-11-04",
            cadence="Weekly",
            status="completed",
            karma_points=25,
            description="Scrub floor tiles with Harpic/Lizol, clean mirror and descale showerhead.",
            completed_at="2026-11-04",
        ),
        Chore(
            id="chore-4",
            title="Drawing Room Sweeping, Mopping & Balcony Dusting",
            category="Living Room",
            assigned_roommate_id="rm-4",
            due_date="2026-11-09",
            cadence="Weekly",
            status="pending",
            karma_points=20,
            description="Mop vitrified tiles with Lizol, dust router table and study desk.",
        ),
        Chore(
            id="chore-5",
            title="Night Utensil Wash & Kent RO Water Jug Refill",
            category="Kitchen",
            assigned_roommate_id="rm-5",
            due_date="2026-11-05",
            cadence="Daily",
            status="pending",
            karma_points=15,
            description="Clear dinner kadhai/tawa from sink and fill 20L drinking water dispenser.",
        ),
    ]
    db.add_all(chores)
    db.add_all(get_default_pantry_items())

    initial_logs = [
        AuditLog(
            id="log-seed-1",
            entity_type="Household",
            entity_id="house-101",
            action="CREATED",
            actor_id="rm-1",
            actor_name="Aditya Kumar Mishra",
            summary="Initialized household 'Shanti Niketan Residency • Flat 402' with room-weighted rent split rules (24% / 20% / 19% / 19% / 18%).",
        ),
        AuditLog(
            id="log-seed-2",
            entity_type="Bill",
            entity_id="bill-1",
            action="PAID",
            actor_id="rm-1",
            actor_name="Aditya Kumar Mishra",
            summary="Paid Monthly Flat Rent (November 2026) of ₹30,000.00 via UPI/NEFT to Landlord Sharma Ji.",
        ),
        AuditLog(
            id="log-seed-3",
            entity_type="Expense",
            entity_id="exp-1",
            action="CREATED",
            actor_id="rm-5",
            actor_name="Hiten Agarwal",
            summary="Logged shared expense 'Reliance Smart Bazaar Monthly Ration & Groceries' (₹3,450.00) split equally across 5 roommates.",
        ),
    ]
    db.add_all(initial_logs)
    db.commit()
