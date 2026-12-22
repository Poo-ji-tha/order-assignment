# Module overview: Authentication and authorization support for the REST API.
# Authentication and authorization support for the REST API.
# Creates and verifies salted password hashes.
# Provides account lookup and public user response shaping.
# Creates, reads, and revokes expiring bearer-token sessions.
# The request guard protects routes and enforces role permissions.
# Login and password recovery endpoints are registered here.
# Google authorization currently redirects to the frontend login page.

import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse, RedirectResponse
from sqlalchemy import delete, func, select

from .common import fail, ok
from .db import SessionLocal, get_db
from .models import AuthSession, User

router = APIRouter()
FRONTEND = os.getenv("FRONTEND_URL", "http://localhost:5173")
PUBLIC = {"/auth/login", "/auth/forgotpassword", "/auth/resetpassword", "/oauth2/authorization/google", "/health"}


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 200_000).hex()
    return f"{salt}${digest}"


def verify(password, stored):
    return bool(stored) and hmac.compare_digest(hash_password(password, stored.split("$")[0]), stored)


def find_user(db, username):
    return db.scalar(select(User).where(func.lower(User.username) == str(username or "").strip().lower()))


def user_dict(u):
    return {"username": u.username, "name": u.name, "roles": [r.name for r in u.roles]}


def token_from(request: Request):
    header = request.headers.get("authorization", "")
    return header[7:] if header.startswith("Bearer ") else request.cookies.get("token")


async def guard(request: Request, call_next):
    """Require a login for everything except PUBLIC, and enforce the same roles as the UI."""
    path = request.url.path
    if request.method == "OPTIONS" or path in PUBLIC:
        return await call_next(request)
    with SessionLocal() as db:
        token = token_from(request)
        session = db.get(AuthSession, token) if token else None
        if not session or session.expires_at < datetime.utcnow() or not session.user.enabled:
            return JSONResponse({"status": "UNAUTHORIZED", "message": "Please log in"}, 401)
        request.state.user = session.user
        roles = {r.name for r in session.user.roles}
    admin = roles & {"OA_ADMIN", "SUPER_ADMIN"}
    admin_area = path.startswith(("/registration", "/roles", "/algorithm", "/parameter", "/ordertype/save"))
    is_read = request.method == "GET"
    user_data = path.startswith(("/registration", "/roles"))
    if not admin and ((user_data) or (not is_read and path != "/auth/logout"
                                      and (admin_area or "OA_EDITOR" not in roles))):
        return JSONResponse({"status": "FORBIDDEN", "message": "You do not have permission for this action"}, 403)
    return await call_next(request)


@router.post("/auth/login")
def login(body: dict, db=Depends(get_db)):
    user = find_user(db, body.get("username"))
    if not user or not user.enabled or not verify(body.get("password") or "", user.password_hash):
        fail("Invalid username or password", 401)
    token = secrets.token_urlsafe(32)
    db.execute(delete(AuthSession).where(AuthSession.expires_at < datetime.utcnow()))
    db.add(AuthSession(token=token, user_id=user.id, expires_at=datetime.utcnow() + timedelta(hours=10)))
    db.commit()
    response = JSONResponse(ok(user_dict(user), "Login successful"))
    response.set_cookie("token", token, httponly=True, samesite="lax", max_age=36000)
    return response


@router.get("/auth/getuserdetails")
def details(request: Request):
    return ok(user_dict(request.state.user))


@router.post("/auth/logout")
def logout(request: Request, db=Depends(get_db)):
    db.execute(delete(AuthSession).where(AuthSession.token == token_from(request)))
    db.commit()
    response = JSONResponse(ok(message="Logged out successfully"))
    response.delete_cookie("token")
    return response


@router.post("/auth/forgotpassword")
def forgot(username: str, db=Depends(get_db)):
    user = find_user(db, username)
    if user and user.enabled:
        user.reset_token = secrets.token_urlsafe(32)
        user.reset_expires = datetime.utcnow() + timedelta(minutes=30)
        db.commit()
        # No mail server is configured: the link is printed in the backend terminal.
        print(f"PASSWORD RESET LINK: {FRONTEND}/resetpassword?token={user.reset_token}", flush=True)
    return ok(message="If the account exists, a reset link has been created")


@router.post("/auth/resetpassword")
def reset(body: dict, db=Depends(get_db)):
    token, password = body.get("token"), body.get("password") or ""
    user = db.scalar(select(User).where(User.reset_token == token)) if token else None
    if not user or user.reset_expires < datetime.utcnow():
        fail("Reset link is invalid or expired")
    if len(password) < 8:
        fail("Password must be at least 8 characters")
    user.password_hash, user.reset_token, user.reset_expires = hash_password(password), None, None
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
    db.commit()
    return ok(message="Password reset successfully")


@router.get("/oauth2/authorization/google")
def google():
    # Google sign-in needs your own Google OAuth client; not configured here.
    return RedirectResponse(f"{FRONTEND}/login?reason=unauthorized")
