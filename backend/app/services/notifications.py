"""
Email (SMTP) & WhatsApp Link Notification Dispatch Service for RoomMate AI.
Reads optional SMTP_* environment variables; falls back to writing RFC-822
outbox records to `backend/dispatched_emails.jsonl` when SMTP_HOST is unset.
"""

import json
import os
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path
from typing import Dict, List
from urllib.parse import quote

OUTBOX_PATH = Path(__file__).resolve().parents[2] / "dispatched_emails.jsonl"


def _build_email_message(reminder: Dict, household_name: str, sender_email: str) -> EmailMessage:
    msg = EmailMessage()
    recipient = reminder.get("memberEmail") or "roommate@example.com"
    bill_title = reminder.get("billTitle", "Utility Bill")
    urgency = reminder.get("urgency", "Standard")
    share_amount = float(reminder.get("shareAmount", 0))
    due_date = reminder.get("dueDate", "Soon")
    member_name = reminder.get("memberName", "Roommate")

    msg["Subject"] = f"[{urgency}] {household_name}: {bill_title} (₹{share_amount:,.2f})"
    msg["From"] = sender_email
    msg["To"] = recipient

    body = (
        f"Namaste {member_name},\n\n"
        f"This is a behaviour-aware reminder from RoomMate AI for {household_name}.\n\n"
        f"• Bill: {bill_title}\n"
        f"• Your Share: ₹{share_amount:,.2f}\n"
        f"• Due Date: {due_date}\n"
        f"• Schedule Note: {reminder.get('plainLanguageReason', '')}\n\n"
        f"Please settle via UPI and mark it paid in the RoomMate AI Bills tab.\n"
    )
    msg.set_content(body)
    return msg


def dispatch_bill_reminders(
    reminders: List[Dict],
    household_name: str,
) -> Dict:
    smtp_host = os.environ.get("SMTP_HOST", "").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_password = os.environ.get("SMTP_PASSWORD", "").strip()
    smtp_from = os.environ.get("SMTP_FROM", smtp_user or "noreply@roommate-ai.local").strip()
    use_tls = os.environ.get("SMTP_USE_TLS", "true").lower() != "false"

    results = []
    dispatched_count = 0

    if not reminders:
        return {
            "mode": "smtp" if smtp_host else "local-outbox",
            "dispatchedCount": 0,
            "results": [],
        }

    if smtp_host:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
            if use_tls:
                server.starttls()
            if smtp_user and smtp_password:
                server.login(smtp_user, smtp_password)

            for rem in reminders:
                recipient = rem.get("memberEmail")
                if not recipient:
                    continue
                msg = _build_email_message(rem, household_name, smtp_from)
                server.send_message(msg)
                dispatched_count += 1
                wa_text = quote(
                    f"Hi {rem.get('memberName', '').split(' ')[0]}, reminder for {rem.get('billTitle')} "
                    f"(Share: ₹{float(rem.get('shareAmount', 0)):,.2f}, Due: {rem.get('dueDate')})."
                )
                results.append({
                    "memberId": rem.get("memberId"),
                    "memberName": rem.get("memberName"),
                    "email": recipient,
                    "billId": rem.get("billId"),
                    "subject": msg["Subject"],
                    "status": "sent",
                    "whatsappLink": f"https://wa.me/?text={wa_text}",
                })
        mode = "smtp"
    else:
        now_iso = datetime.now(timezone.utc).isoformat()
        OUTBOX_PATH.parent.mkdir(parents=True, exist_ok=True)
        with OUTBOX_PATH.open("a", encoding="utf-8") as fh:
            for rem in reminders:
                recipient = rem.get("memberEmail")
                if not recipient:
                    continue
                msg = _build_email_message(rem, household_name, smtp_from)
                record = {
                    "timestamp": now_iso,
                    "to": recipient,
                    "from": smtp_from,
                    "subject": msg["Subject"],
                    "body": msg.get_content(),
                }
                fh.write(json.dumps(record) + "\n")
                dispatched_count += 1
                wa_text = quote(
                    f"Hi {rem.get('memberName', '').split(' ')[0]}, reminder for {rem.get('billTitle')} "
                    f"(Share: ₹{float(rem.get('shareAmount', 0)):,.2f}, Due: {rem.get('dueDate')})."
                )
                results.append({
                    "memberId": rem.get("memberId"),
                    "memberName": rem.get("memberName"),
                    "email": recipient,
                    "billId": rem.get("billId"),
                    "subject": msg["Subject"],
                    "status": "queued_local_outbox",
                    "whatsappLink": f"https://wa.me/?text={wa_text}",
                })
        mode = "local-outbox"

    return {
        "mode": mode,
        "dispatchedCount": dispatched_count,
        "results": results,
    }
