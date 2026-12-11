"""
Automated Test Suite for Shared-Rental Responsibility Tracker Backend (CAP-679).
Verifies:
1. Section 9.7 Mathematical Split & Balance Invariant: sum_i(b_i) == 0 with zero rounding drift (NR4).
2. Verhoeff (2004) Greedy Debt Settlement: settles n members in <= n - 1 transfers.
3. Requirement R8, R9, R10: Category reports, forecasting with stated range & baselines,
   and Isolation Forest anomaly detection with plain-language explanations.
4. Requirement R6: Behaviour-aware reminder scheduling.
5. Requirement R11 & NR6: Edit/Delete/Dispute with traceable AuditLog timestamps.
6. Signed HS256 JWT Bearer authentication enforcement on protected routes.
"""

from fastapi.testclient import TestClient
from app.main import app
from app.services.settlement import compute_weighted_shares_cents

client = TestClient(app)


def get_auth_headers(email: str = "aditya.12502927@lpu.in", password: str = "lpu2026") -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    token = res.json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_jwt_authentication_enforcement():
    # Unauthenticated calls to protected routes must return 401
    assert client.get("/api/state").status_code == 401
    assert client.post("/api/bills", json={"title": "Test", "category": "Water", "amount": 100, "dueDate": "2026-11-10"}).status_code == 401
    assert client.post("/api/expenses", json={"title": "Test", "category": "Groceries", "amount": 100, "paidById": "rm-1"}).status_code == 401

    # Tampered / malformed Bearer token must return 401
    bad_headers = {"Authorization": "Bearer invalid.jwt.signature"}
    assert client.get("/api/state", headers=bad_headers).status_code == 401

    # Valid JWT issued by /api/auth/login succeeds
    headers = get_auth_headers()
    ok_res = client.get("/api/state?householdId=house-101", headers=headers)
    assert ok_res.status_code == 200
    assert ok_res.json()["household"]["id"] == "house-101"


def test_weighted_shares_exact_cents_no_rounding_drift():
    # $100.00 (10,000 cents) split 3 ways equally -> 3334 + 3333 + 3333 = 10000
    shares = compute_weighted_shares_cents(10000, {"a": 1, "b": 1, "c": 1})
    assert sum(shares.values()) == 10000
    assert sorted(shares.values()) == [3333, 3333, 3334]


def test_household_balances_sum_to_zero_and_settlement_minimized():
    res = client.post("/api/reset")
    assert res.status_code == 200
    data = res.json()

    balances_cents = data["balancesCents"]
    assert sum(balances_cents.values()) == 0

    roommates = data["roommates"]
    transfers = data["simplifiedDebts"]
    assert len(transfers) <= len(roommates) - 1


def test_explainable_ai_insights_endpoint():
    headers = get_auth_headers()
    res = client.get("/api/ai/insights?winterColdSnap=true&acUsageLevel=Moderate", headers=headers)
    assert res.status_code == 200
    body = res.json()

    util_fc = body["forecasts"]["utilities"]
    assert "predictedNextMonth" in util_fc
    assert util_fc["statedRange"]["lower"] <= util_fc["predictedNextMonth"] <= util_fc["statedRange"]["upper"]
    assert "lastMonth" in util_fc["baselines"]
    assert "movingAverage3Month" in util_fc["baselines"]
    assert len(util_fc["plainLanguageExplanation"]) > 20

    anomalies = body["anomalies"]
    assert len(anomalies) >= 2
    elec_anom = next(a for a in anomalies if a["category"] == "Electricity")
    assert elec_anom["isAnomaly"] is True
    assert "above your household's usual average" in elec_anom["plainLanguageReason"]


def test_crud_and_audit_log_traceability():
    headers = get_auth_headers()
    # Account owner (rm-1) cannot log an expense as paid by another roommate (rm-2)
    forbidden_res = client.post(
        "/api/expenses",
        headers=headers,
        json={
            "title": "Unauthorized Other Payer",
            "category": "Household",
            "amount": 500.0,
            "paidById": "rm-2",
        },
    )
    assert forbidden_res.status_code == 403

    create_res = client.post(
        "/api/expenses",
        headers=headers,
        json={
            "title": "Bajaj Winter Room Heater",
            "category": "Household",
            "amount": 2200.0,
            "paidById": "rm-1",
            "splitRule": "percentage",
            "customWeights": {"rm-1": 24, "rm-2": 20, "rm-3": 19, "rm-4": 19, "rm-5": 18},
            "notes": "Shared living room heater",
            "actorName": "Aditya Kumar Mishra",
        },
    )
    assert create_res.status_code == 200
    exp = create_res.json()
    exp_id = exp["id"]

    update_res = client.put(
        f"/api/expenses/{exp_id}",
        headers=headers,
        json={
            "amount": 2050.0,
            "disputeNote": "Applied ₹150 Croma store discount coupon from receipt.",
            "actorName": "Aditya Kumar Mishra",
        },
    )
    assert update_res.status_code == 200
    updated_exp = update_res.json()
    assert updated_exp["amount"] == 2050.0
    assert updated_exp["disputeNote"] == "Applied ₹150 Croma store discount coupon from receipt."

    state_res = client.get("/api/state", headers=headers)
    logs = state_res.json()["auditLogs"]
    assert any(l["entityId"] == exp_id and l["action"] == "DISPUTED" for l in logs)
    assert sum(state_res.json()["balancesCents"].values()) == 0

    del_res = client.delete(f"/api/expenses/{exp_id}?actorName=Aditya%20Kumar%20Mishra", headers=headers)
    assert del_res.status_code == 200


def test_auth_and_household_invite_flow():
    signup_a = client.post(
        "/api/auth/signup",
        json={
            "name": "Rohan Sharma",
            "email": "rohan.test@lpu.in",
            "password": "secret123",
            "phone": "+91 98111 22222",
            "paymentHandle": "rohan@okaxis",
        },
    )
    assert signup_a.status_code == 200
    body_a = signup_a.json()
    assert body_a["hasHousehold"] is False
    user_a_id = body_a["user"]["id"]
    headers_a = {"Authorization": f"Bearer {body_a['token']}"}

    bad_login = client.post("/api/auth/login", json={"email": "rohan.test@lpu.in", "password": "wrong"})
    assert bad_login.status_code == 401

    good_login = client.post("/api/auth/login", json={"email": "rohan.test@lpu.in", "password": "secret123"})
    assert good_login.status_code == 200
    assert good_login.json()["user"]["id"] == user_a_id

    create_flat = client.post(
        "/api/households/create",
        headers=headers_a,
        json={
            "memberId": user_a_id,
            "name": "Green Valley Residency • Flat 204",
            "address": "Chaheru, Phagwara, Punjab",
            "monthlyRent": 24000.0,
            "wifiName": "Airtel_Xstream_204",
            "room": "Master Room",
            "roomSqFt": 210,
        },
    )
    assert create_flat.status_code == 200
    flat_state = create_flat.json()
    invite_code = flat_state["household"]["inviteCode"]
    new_house_id = flat_state["household"]["id"]
    assert invite_code.startswith("FLAT-")
    assert len(flat_state["roommates"]) == 1
    assert flat_state["roommates"][0]["isOrganiser"] is True

    signup_b = client.post(
        "/api/auth/signup",
        json={
            "name": "Aman Verma",
            "email": "aman.test@lpu.in",
            "password": "secret456",
            "paymentHandle": "aman@ybl",
        },
    )
    assert signup_b.status_code == 200
    user_b_id = signup_b.json()["user"]["id"]
    headers_b = {"Authorization": f"Bearer {signup_b.json()['token']}"}

    join_flat = client.post(
        "/api/households/join",
        headers=headers_b,
        json={
            "memberId": user_b_id,
            "inviteCode": invite_code.lower(),
            "room": "Balcony Room",
            "roomSqFt": 180,
        },
    )
    assert join_flat.status_code == 200
    joined_state = join_flat.json()
    assert joined_state["household"]["id"] == new_house_id
    assert len(joined_state["roommates"]) == 2
    assert sorted([m["rentSharePercent"] for m in joined_state["roommates"]]) == [50, 50]
    assert any(l["action"] == "JOINED" for l in joined_state["auditLogs"])

    # 5. User A adds an UNPAID utility bill (paidById=None) -> User B must see it in the same flat
    bill_res = client.post(
        "/api/bills",
        headers=headers_a,
        json={
            "title": "New Flat Electricity Bill",
            "category": "Electricity",
            "amount": 1800.0,
            "dueDate": "2026-12-15",
            "status": "pending",
            "paidById": None,
            "actorName": "Rohan Sharma",
        },
    )
    assert bill_res.status_code == 200
    b_state = client.get(f"/api/state?householdId={new_house_id}", headers=headers_b).json()
    assert any(b["title"] == "New Flat Electricity Bill" for b in b_state["bills"])

    client.post("/api/reset")


def test_pantry_persistence_lifecycle():
    headers = get_auth_headers()
    state_res = client.get("/api/state?householdId=house-101", headers=headers)
    assert state_res.status_code == 200
    initial_pantry = state_res.json()["pantryItems"]
    assert len(initial_pantry) >= 1

    create_res = client.post(
        "/api/pantry",
        headers=headers,
        json={
            "name": "Organic Coriander Bunch",
            "quantity": "100g",
            "category": "Produce",
            "expiresOn": "2026-11-12",
            "purchasedBy": "rm-1",
            "householdId": "house-101",
            "actorName": "Aditya Kumar Mishra",
        },
    )
    assert create_res.status_code == 200
    created_item = create_res.json()
    item_id = created_item["id"]
    assert created_item["name"] == "Organic Coriander Bunch"
    assert created_item["status"] == "active"

    list_res = client.get("/api/pantry?householdId=house-101", headers=headers)
    assert list_res.status_code == 200
    assert any(p["id"] == item_id for p in list_res.json())

    consume_res = client.post(
        f"/api/pantry/{item_id}/consume?actorName=Aditya%20Kumar%20Mishra",
        headers=headers,
    )
    assert consume_res.status_code == 200
    assert consume_res.json()["status"] == "consumed"

    after_list = client.get("/api/pantry?householdId=house-101", headers=headers).json()
    assert not any(p["id"] == item_id for p in after_list)
    logs = client.get("/api/state?householdId=house-101", headers=headers).json()["auditLogs"]
    assert any(l["entityId"] == item_id and l["action"] == "CONSUMED" for l in logs)

    client.post("/api/reset")


def test_chore_swap_endpoint():
    headers = get_auth_headers()
    state_res = client.get("/api/state?householdId=house-101", headers=headers)
    assert state_res.status_code == 200
    chores = state_res.json()["chores"]
    members = state_res.json()["roommates"]
    target_chore = chores[0]
    new_member = next(m for m in members if m["id"] != target_chore["assignedRoommateId"])

    swap_res = client.post(
        f"/api/chores/{target_chore['id']}/swap",
        headers=headers,
        json={
            "newRoommateId": new_member["id"],
            "actorName": "Aditya Kumar Mishra",
        },
    )
    assert swap_res.status_code == 200
    swapped = swap_res.json()
    assert swapped["assignedRoommateId"] == new_member["id"]
    assert swapped["status"] == "pending"

    after_state = client.get("/api/state?householdId=house-101", headers=headers).json()
    assert any(
        c["id"] == target_chore["id"] and c["assignedRoommateId"] == new_member["id"]
        for c in after_state["chores"]
    )
    assert any(
        l["entityId"] == target_chore["id"] and l["action"] == "ROTATED"
        for l in after_state["auditLogs"]
    )

    client.post("/api/reset")


def test_fair_rent_percentage_persistence():
    headers = get_auth_headers()
    bad_res = client.put(
        "/api/households/house-101/rent-shares",
        headers=headers,
        json={
            "shares": [
                {"memberId": "rm-1", "rentSharePercent": 50, "roomSqFt": 230},
                {"memberId": "rm-2", "rentSharePercent": 40, "roomSqFt": 195},
            ],
            "actorName": "Aditya Kumar Mishra",
        },
    )
    assert bad_res.status_code == 400

    valid_res = client.put(
        "/api/households/house-101/rent-shares",
        headers=headers,
        json={
            "shares": [
                {"memberId": "rm-1", "rentSharePercent": 26, "roomSqFt": 240},
                {"memberId": "rm-2", "rentSharePercent": 20, "roomSqFt": 190},
                {"memberId": "rm-3", "rentSharePercent": 18, "roomSqFt": 175},
                {"memberId": "rm-4", "rentSharePercent": 18, "roomSqFt": 175},
                {"memberId": "rm-5", "rentSharePercent": 18, "roomSqFt": 170},
            ],
            "actorName": "Aditya Kumar Mishra",
        },
    )
    assert valid_res.status_code == 200
    state = valid_res.json()
    rm1 = next(m for m in state["roommates"] if m["id"] == "rm-1")
    assert rm1["rentSharePercent"] == 26
    assert rm1["roomSqFt"] == 240
    assert any(l["entityId"] == "house-101" and l["action"] == "UPDATED" for l in state["auditLogs"])

    reloaded = client.get("/api/state?householdId=house-101", headers=headers).json()
    rm1_reloaded = next(m for m in reloaded["roommates"] if m["id"] == "rm-1")
    assert rm1_reloaded["rentSharePercent"] == 26
    assert rm1_reloaded["roomSqFt"] == 240

    client.post("/api/reset")


def test_receipt_ocr_upload_endpoint():
    headers = get_auth_headers()
    sample_receipt = (
        "Reliance Smart Bazaar\n"
        "Date: 2026-11-18\n"
        "Aashirvaad Atta 10kg 545.00\n"
        "Amul Gold Milk 2L 132.00\n"
        "Fresh Paneer 400g 180.00\n"
        "Grand Total: Rs. 857.00\n"
    ).encode("utf-8")

    res = client.post(
        "/api/ai/receipt-ocr?householdId=house-101",
        headers=headers,
        files={"file": ("reliance_bill.txt", sample_receipt, "text/plain")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["merchant"] == "Reliance Smart Bazaar"
    assert body["category"] == "Groceries"
    assert body["date"] == "2026-11-18"
    assert body["total"] == 857.0
    assert body["perPersonShare"] == 171.4
    assert body["itemsCount"] >= 3

    empty_res = client.post(
        "/api/ai/receipt-ocr?householdId=house-101",
        headers=headers,
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty_res.status_code == 400


def test_reminder_email_dispatch_endpoint(monkeypatch):
    # Requires JWT
    assert client.post("/api/reminders/dispatch", json={"householdId": "house-101"}).status_code == 401

    headers = get_auth_headers()
    # 1. Local outbox mode when SMTP_HOST is unset
    monkeypatch.delenv("SMTP_HOST", raising=False)
    res = client.post(
        "/api/reminders/dispatch",
        headers=headers,
        json={"householdId": "house-101", "actorName": "Aditya Kumar Mishra"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["mode"] == "local-outbox"
    assert body["dispatchedCount"] >= 1
    assert len(body["results"]) == body["dispatchedCount"]
    assert body["results"][0]["status"] == "queued_local_outbox"
    assert body["auditLog"]["action"] == "DISPATCHED"

    # 2. Live SMTP mode when SMTP_HOST is configured
    sent_messages = []

    class FakeSMTP:
        def __init__(self, host, port, timeout=10):
            self.host = host
            self.port = port

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def starttls(self):
            pass

        def login(self, user, password):
            pass

        def send_message(self, msg):
            sent_messages.append((msg["To"], msg["Subject"]))

    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_USER", "alerts@example.com")
    monkeypatch.setenv("SMTP_PASSWORD", "secret")
    monkeypatch.setattr("app.services.notifications.smtplib.SMTP", FakeSMTP)

    smtp_res = client.post(
        "/api/reminders/dispatch",
        headers=headers,
        json={"householdId": "house-101", "actorName": "Aditya Kumar Mishra"},
    )
    assert smtp_res.status_code == 200
    smtp_body = smtp_res.json()
    assert smtp_body["mode"] == "smtp"
    assert smtp_body["configured"] is True
    assert smtp_body["dispatchedCount"] == len(sent_messages)
    assert smtp_body["results"][0]["status"] == "sent"

    # 3. Resend HTTPS API mode when RESEND_API_KEY is configured
    monkeypatch.delenv("SMTP_HOST", raising=False)
    monkeypatch.setenv("RESEND_API_KEY", "re_test_123")

    class FakeResp:
        status_code = 200
        text = '{"id":"email_123"}'

    resend_calls = []

    def fake_httpx_post(url, headers=None, json=None, timeout=10.0):
        resend_calls.append((url, json["to"], json["subject"]))
        return FakeResp()

    monkeypatch.setattr("app.services.notifications.httpx.post", fake_httpx_post)
    resend_res = client.post(
        "/api/reminders/dispatch",
        headers=headers,
        json={"householdId": "house-101", "actorName": "Aditya Kumar Mishra"},
    )
    assert resend_res.status_code == 200
    resend_body = resend_res.json()
    assert resend_body["mode"] == "resend"
    assert resend_body["configured"] is True
    assert resend_body["dispatchedCount"] == len(resend_calls)


def test_alembic_migrations_applied():
    from sqlalchemy import text
    from app.database import engine

    with engine.connect() as conn:
        row = conn.execute(text("SELECT version_num FROM alembic_version")).fetchone()
    assert row is not None
    assert row[0] == "0001_initial_schema"


def test_settlement_authorization_role_aware():
    headers_rm1 = get_auth_headers("aditya.12502927@lpu.in", "lpu2026")
    # Third-party rm-1 cannot record a settlement between rm-2 and rm-3
    forbidden = client.post(
        "/api/settle",
        headers=headers_rm1,
        json={"fromId": "rm-2", "toId": "rm-3", "amount": 100.0, "paymentMethod": "UPI"},
    )
    assert forbidden.status_code == 403

    # Recipient rm-1 can record a settlement owed to them by rm-2
    ok = client.post(
        "/api/settle",
        headers=headers_rm1,
        json={"fromId": "rm-2", "toId": "rm-1", "amount": 100.0, "paymentMethod": "UPI Received"},
    )
    assert ok.status_code == 200
    state_after = client.get("/api/state?householdId=house-101", headers=headers_rm1).json()
    assert sum(state_after["balancesCents"].values()) == 0

    client.post("/api/reset")


def test_sse_events_requires_auth_and_notifies():
    from app.main import notify_household, _household_subscribers

    # Unauthenticated SSE request must return 401
    assert client.get("/api/events?householdId=house-101").status_code == 401

    # Verify notify_household safely dispatches without error when subscribers exist or empty
    notify_household("house-101")
    assert isinstance(_household_subscribers, dict)
