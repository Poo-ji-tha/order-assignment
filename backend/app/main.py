# Module overview: FastAPI application setup and cross-cutting API behavior.
# FastAPI application setup and cross-cutting API behavior.
# Imports ORM models so their tables register with SQLAlchemy metadata.
# Creates missing tables when the application module starts.
# Installs the authentication guard for incoming HTTP requests.
# Converts HTTP and database integrity errors to JSON envelopes.
# Exposes the health endpoint for basic availability checks.
# Registers authentication, catalog, coverage, algorithm, assignment, and user routers.

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from . import auth, models  # noqa: F401  (models registers the tables)
from .db import Base, engine
from .routers import algorithm, assignment, catalog, coverage, users

Base.metadata.create_all(engine)
app = FastAPI(title="Order Assignment API")
app.middleware("http")(auth.guard)


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    name = {400: "BAD_REQUEST", 401: "UNAUTHORIZED", 404: "NOT_FOUND"}.get(exc.status_code, "ERROR")
    return JSONResponse({"status": name, "message": exc.detail, "data": None}, exc.status_code)


@app.exception_handler(IntegrityError)
async def db_error(_: Request, exc: IntegrityError):
    return JSONResponse({"status": "BAD_REQUEST", "data": None,
                         "message": "This record already exists or is used by other records"}, 400)


@app.get("/health")
def health():
    return {"status": "OK"}


for module in (auth, catalog, coverage, algorithm, assignment, users):
    app.include_router(module.router)
