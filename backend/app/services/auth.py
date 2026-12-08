"""
Lightweight RFC 7519 HS256 JWT creation & verification using Python standard library.
"""

import base64
import hashlib
import hmac
import json
import os
import time
from typing import Optional

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Member

JWT_SECRET = os.environ.get("ROOMMATE_JWT_SECRET", "roommate-ai-lpu-cap679-jwt-secret-2026")
JWT_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * ((4 - len(segment) % 4) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def create_access_token(
    member_id: str,
    email: str,
    household_id: Optional[str] = None,
    ttl_seconds: int = JWT_TTL_SECONDS,
) -> str:
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": member_id,
        "email": email,
        "householdId": household_id,
        "iat": now,
        "exp": now + ttl_seconds,
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(sig)}"


def decode_access_token(token: str) -> dict:
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Malformed JWT token.")

    header_b64, payload_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(JWT_SECRET.encode("utf-8"), signing_input, hashlib.sha256).digest()

    try:
        actual_sig = _b64url_decode(sig_b64)
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid JWT encoding.")

    if not hmac.compare_digest(expected_sig, actual_sig):
        raise HTTPException(status_code=401, detail="Invalid JWT signature.")

    exp = payload.get("exp")
    if exp is not None and int(time.time()) > int(exp):
        raise HTTPException(status_code=401, detail="JWT token has expired.")

    if not payload.get("sub"):
        raise HTTPException(status_code=401, detail="JWT missing subject.")

    return payload


def get_current_member(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Member:
    """FastAPI dependency enforcing `Authorization: Bearer <jwt>` on protected routes."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid Authorization Bearer token.",
        )

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Empty Bearer token.")

    claims = decode_access_token(token)
    member = db.query(Member).filter(Member.id == claims["sub"]).first()
    if not member:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")

    return member
