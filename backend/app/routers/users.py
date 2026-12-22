# Module overview: Administrative endpoints for users and authorization roles.
# Administrative endpoints for users and authorization roles.
# Serializers shape user and role records for frontend screens.
# User routes support search, paging, creation, and account updates.
# Role routes expose available roles and user role membership.
# Password values are hashed through the authentication helper.
# Role changes and account updates are written to the audit log.
# Authorization checks are applied by the shared authentication guard.

"""User management (admin only - enforced in auth.guard)."""
from fastapi import APIRouter, Depends, Request
from sqlalchemy import select

from .. import models as m
from ..auth import find_user, hash_password
from ..common import audit, fail, get_or_404, ok, page, required
from ..db import get_db

router = APIRouter()


def role_dict(r):
    return {"id": r.id, "name": r.name, "createdAt": r.created_at.isoformat() + "Z",
            "modifiedAt": r.modified_at.isoformat() + "Z"}


def user_dict(u):
    return {"id": u.id, "name": u.name, "username": u.username, "email": u.username,
            "companyName": u.company_name, "enabled": u.enabled, "createdAt": u.created_at.isoformat() + "Z",
            "roles": [{"id": r.id, "name": r.name} for r in u.roles]}


def companies(db):
    return sorted({"My Company"} | set(db.scalars(select(m.Partner.name))))


@router.get("/registration/users")
def users(pageNo: int = 1, pageSize: int = 10, searchValues: str = "", db=Depends(get_db)):
    rows = [user_dict(u) for u in db.scalars(select(m.User).order_by(m.User.id))]
    term = searchValues.strip().lower()
    rows = [r for r in rows if term in f'{r["name"]} {r["username"]} {r["companyName"]}'.lower()]
    start = (max(pageNo, 1) - 1) * pageSize
    return ok({"users": rows[start:start + pageSize], "totalItems": len(rows), "companyNameList": companies(db)})


@router.get("/registration/users/{ident}")
def user_one(ident: int, db=Depends(get_db)):
    return ok({"user": user_dict(get_or_404(db, m.User, ident))})


@router.get("/registration/registration-form")
def form(db=Depends(get_db)):
    return ok({"companyNameList": companies(db)})


@router.post("/registration/adduser")
def add_user(body: dict, request: Request, db=Depends(get_db)):
    username = required(body.get("username") or body.get("email"), "Email").lower()
    existing = find_user(db, username)
    if body.get("id"):
        user = get_or_404(db, m.User, body["id"])
        if existing and existing.id != user.id:
            fail("A user with this email already exists")
    else:
        user = existing or m.User()
        if existing:
            fail("A user with this email already exists")
    user.username, user.name, user.company_name = username, body.get("name"), body.get("companyName")
    user.enabled = body.get("enabled", True)
    if body.get("password"):
        if len(body["password"]) < 8:
            fail("Password must be at least 8 characters")
        user.password_hash = hash_password(body["password"])
    db.add(user)
    audit(db, request, "User", "UPDATE" if body.get("id") else "CREATE", username)
    db.commit()
    return ok(user_dict(user), "User saved successfully")


@router.get("/registration/users/{ident}/roles")
def user_roles(ident: int, db=Depends(get_db)):
    have = [r.name for r in get_or_404(db, m.User, ident).roles]
    return ok({"existingRolesList": have,
               "nonExistingRolesList": [n for n in db.scalars(select(m.Role.name)) if n not in have]})


def change_roles(db, request, ident, names, add):
    user = get_or_404(db, m.User, ident)
    for role in db.scalars(select(m.Role).where(m.Role.name.in_(names.split(",")))):
        if add and role not in user.roles:
            user.roles.append(role)
        elif not add and role in user.roles:
            user.roles.remove(role)
    audit(db, request, "User", "UPDATE", f"roles of {user.username}")
    db.commit()
    return ok(message="Roles updated successfully")


@router.post("/registration/users/{ident}/roles/add")
def roles_add(ident: int, roles: str, request: Request, db=Depends(get_db)):
    return change_roles(db, request, ident, roles, True)


@router.post("/registration/users/{ident}/roles/delete")
def roles_delete(ident: int, roles: str, request: Request, db=Depends(get_db)):
    return change_roles(db, request, ident, roles, False)


@router.get("/roles/list/{page_no}/{page_size}")
def roles(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    return page([role_dict(r) for r in db.scalars(select(m.Role).order_by(m.Role.id))], page_no, page_size, request)


@router.get("/roles/getbyname/{name}")
def role_by_name(name: str, db=Depends(get_db)):
    found = db.scalar(select(m.Role).filter_by(name=name))
    return ok(role_dict(found)) if found else fail("Role not found", 404)


@router.get("/roles/{ident}")
def role_one(ident: int, db=Depends(get_db)):
    return ok(role_dict(get_or_404(db, m.Role, ident)))


@router.post("/roles/save")
def role_save(body: dict, request: Request, db=Depends(get_db)):
    role = get_or_404(db, m.Role, body["id"]) if body.get("id") else m.Role()
    role.name = required(body.get("name"), "Role name")
    db.add(role)
    audit(db, request, "Role", "UPDATE" if body.get("id") else "CREATE", role.name)
    db.commit()
    return ok(message="Role saved successfully")
