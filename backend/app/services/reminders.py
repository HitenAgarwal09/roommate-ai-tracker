"""
Section 7 Gap Analysis & Requirement R6:
Behaviour-Aware Reminders Service.
Instead of generic alerts that ignore when each person usually pays, reminder lead time
is tailored to each roommate's historical payment pattern (`avg_payment_delay_days`).
"""

from typing import List, Dict


def build_behaviour_aware_reminders(bills: List[dict], members: List[dict]) -> List[Dict]:
    reminders = []
    unpaid_bills = [b for b in bills if b.get("status") != "paid"]

    for bill in unpaid_bills:
        amount = float(bill.get("amount", 0))
        per_person = round(amount / max(len(members), 1), 2)
        is_overdue = bill.get("status") == "overdue"

        for m in members:
            delay_days = int(m.get("avgPaymentDelayDays") or m.get("avg_payment_delay_days") or 0)
            # Standard reminder is 2 days before due date; add extra lead days for late payers
            lead_days = 2 + max(0, delay_days)

            if delay_days > 1:
                pattern_label = f"Usually pays ~{delay_days} days after first alert"
                schedule_reason = (
                    f"Early nudge scheduled {lead_days} days before due date (adjusted +{delay_days}d "
                    f"for {m['name']}'s historical payment timing)."
                )
            elif delay_days < 0:
                pattern_label = f"Consistent early payer ({abs(delay_days)}d ahead)"
                schedule_reason = (
                    f"Light confirmation reminder 2 days before due date ({m['name']} rarely misses deadlines)."
                )
            else:
                pattern_label = "On-time payer"
                schedule_reason = f"Standard reminder scheduled {lead_days} days before due date."

            reminders.append({
                "id": f"rem-{bill['id']}-{m['id']}",
                "billId": bill["id"],
                "billTitle": bill["title"],
                "billCategory": bill.get("category", "Utility"),
                "dueDate": bill.get("dueDate") or bill.get("due_date"),
                "billStatus": bill.get("status", "pending"),
                "memberId": m["id"],
                "memberName": m["name"],
                "memberEmail": m.get("email", ""),
                "shareAmount": per_person,
                "avgPaymentDelayDays": delay_days,
                "recommendedLeadDays": lead_days,
                "behaviourPattern": pattern_label,
                "plainLanguageReason": schedule_reason,
                "urgency": "High (Overdue)" if is_overdue else ("Adaptive Early Alert" if delay_days > 1 else "Standard"),
                "channel": "Email (FastAPI Notification Service)",
            })

    return reminders
