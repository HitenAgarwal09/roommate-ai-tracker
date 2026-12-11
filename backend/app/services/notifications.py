"""
Email (Resend HTTPS API / SMTP) & WhatsApp Link Notification Dispatch Service.
Priority order:
1. RESEND_API_KEY (HTTPS port 443 — works reliably on Render free tier)
2. SMTP_HOST (supports both port 465 SMTP_SSL and port 587 STARTTLS)
3. Local RFC-822 outbox fallback (`backend/dispatched_emails.jsonl`) when unconfigured.
"""

import json
import os
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path
from typing import Dict, List
from urllib.parse import quote

import httpx

OUTBOX_PATH = Path(__file__).resolve().parents[2] / "dispatched_emails.jsonl"


def _build_reminder_copy(reminder: Dict, household_name: str) -> tuple[str, str, str, str]:
    recipient = reminder.get("memberEmail") or "roommate@example.com"
    bill_title = reminder.get("billTitle", "Utility Bill")
    urgency = reminder.get("urgency", "Standard")
    share_amount = float(reminder.get("shareAmount", 0))
    due_date = reminder.get("dueDate", "Soon")
    member_name = reminder.get("memberName", "Roommate")

    subject = f"[{urgency}] {household_name}: {bill_title} (₹{share_amount:,.2f})"
    body = (
        f"Namaste {member_name},\n\n"
        f"This is a behaviour-aware reminder from RoomMate AI for {household_name}.\n\n"
        f"• Bill: {bill_title}\n"
        f"• Your Share: ₹{share_amount:,.2f}\n"
        f"• Due Date: {due_date}\n"
        f"• Schedule Note: {reminder.get('plainLanguageReason', '')}\n\n"
        f"Please settle via UPI and mark it paid in the RoomMate AI Bills tab.\n"
    )
    wa_text = quote(
        f"Hi {member_name.split(' ')[0]}, reminder for {bill_title} "
        f"(Share: ₹{share_amount:,.2f}, Due: {due_date})."
    )
    mailto_link = f"mailto:{recipient}?subject={quote(subject)}&body={quote(body)}"
    return recipient, subject, body, f"https://wa.me/?text={wa_text}", mailto_link


def _build_email_message(reminder: Dict, household_name: str, sender_email: str) -> EmailMessage:
    recipient, subject, body, _, _ = _build_reminder_copy(reminder, household_name)
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender_email
    msg["To"] = recipient
    msg.set_content(body)
    return msg


def dispatch_bill_reminders(
    reminders: List[Dict],
    household_name: str,
) -> Dict:
    resend_api_key = os.environ.get("RESEND_API_KEY", "").strip()
    resend_from = os.environ.get("RESEND_FROM", "RoomMate AI <onboarding@resend.dev>").strip()

    smtp_host = os.environ.get("SMTP_HOST", "").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", "587"))
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_password = os.environ.get("SMTP_PASSWORD", "").strip()
    smtp_from = os.environ.get("SMTP_FROM", smtp_user or "noreply@roommate-ai.local").strip()
    use_tls = os.environ.get("SMTP_USE_TLS", "true").lower() != "false"

    results = []
    dispatched_count = 0
    failed_count = 0

    if not reminders:
        mode = "resend" if resend_api_key else ("smtp" if smtp_host else "local-outbox")
        return {
            "mode": mode,
            "configured": bool(resend_api_key or smtp_host),
            "dispatchedCount": 0,
            "failedCount": 0,
            "results": [],
        }

    # 1. Resend HTTPS API (recommended for cloud hosts like Render)
    if resend_api_key:
        for rem in reminders:
            if not rem.get("memberEmail"):
                continue
            recipient, subject, body, wa_link, mailto_link = _build_reminder_copy(rem, household_name)
            try:
                resp = httpx.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {resend_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": resend_from,
                        "to": [recipient],
                        "subject": subject,
                        "text": body,
                    },
                    timeout=10.0,
                )
                ok = 200 <= resp.status_code < 300
                if ok:
                    dispatched_count += 1
                else:
                    failed_count += 1
                results.append({
                    "memberId": rem.get("memberId"),
                    "memberName": rem.get("memberName"),
                    "email": recipient,
                    "billId": rem.get("billId"),
                    "subject": subject,
                    "status": "sent" if ok else f"failed ({resp.status_code})",
                    "error": None if ok else resp.text[:200],
                    "whatsappLink": wa_link,
                    "mailtoLink": mailto_link,
                })
            except Exception as exc:
                failed_count += 1
                results.append({
                    "memberId": rem.get("memberId"),
                    "memberName": rem.get("memberName"),
                    "email": recipient,
                    "billId": rem.get("billId"),
                    "subject": subject,
                    "status": "failed",
                    "error": str(exc)[:200],
                    "whatsappLink": wa_link,
                    "mailtoLink": mailto_link,
                })
        return {
            "mode": "resend",
            "configured": True,
            "dispatchedCount": dispatched_count,
            "failedCount": failed_count,
            "results": results,
        }

    # 2. Direct SMTP (supports port 465 SSL and port 587 STARTTLS)
    if smtp_host:
        smtp_cls = smtplib.SMTP_SSL if smtp_port == 465 else smtplib.SMTP
        with smtp_cls(smtp_host, smtp_port, timeout=12) as server:
            if smtp_port != 465 and use_tls:
                server.starttls()
            if smtp_user and smtp_password:
                server.login(smtp_user, smtp_password)

            for rem in reminders:
                if not rem.get("memberEmail"):
                    continue
                recipient, subject, _, wa_link, mailto_link = _build_reminder_copy(rem, household_name)
                msg = _build_email_message(rem, household_name, smtp_from)
                try:
                    server.send_message(msg)
                    dispatched_count += 1
                    results.append({
                        "memberId": rem.get("memberId"),
                        "memberName": rem.get("memberName"),
                        "email": recipient,
                        "billId": rem.get("billId"),
                        "subject": subject,
                        "status": "sent",
                        "whatsappLink": wa_link,
                        "mailtoLink": mailto_link,
                    })
                except Exception as exc:
                    failed_count += 1
                    results.append({
                        "memberId": rem.get("memberId"),
                        "memberName": rem.get("memberName"),
                        "email": recipient,
                        "billId": rem.get("billId"),
                        "subject": subject,
                        "status": "failed",
                        "error": str(exc)[:200],
                        "whatsappLink": wa_link,
                        "mailtoLink": mailto_link,
                    })
        return {
            "mode": "smtp",
            "configured": True,
            "dispatchedCount": dispatched_count,
            "failedCount": failed_count,
            "results": results,
        }

    # 3. Local RFC-822 outbox fallback when neither RESEND_API_KEY nor SMTP_HOST is set
    now_iso = datetime.now(timezone.utc).isoformat()
    OUTBOX_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTBOX_PATH.open("a", encoding="utf-8") as fh:
        for rem in reminders:
            if not rem.get("memberEmail"):
                continue
            recipient, subject, body, wa_link, mailto_link = _build_reminder_copy(rem, household_name)
            record = {
                "timestamp": now_iso,
                "to": recipient,
                "from": smtp_from,
                "subject": subject,
                "body": body,
            }
            fh.write(json.dumps(record) + "\n")
            dispatched_count += 1
            results.append({
                "memberId": rem.get("memberId"),
                "memberName": rem.get("memberName"),
                "email": recipient,
                "billId": rem.get("billId"),
                "subject": subject,
                "status": "queued_local_outbox",
                "whatsappLink": wa_link,
                "mailtoLink": mailto_link,
            })

    return {
        "mode": "local-outbox",
        "configured": False,
        "dispatchedCount": dispatched_count,
        "failedCount": 0,
        "results": results,
    }
