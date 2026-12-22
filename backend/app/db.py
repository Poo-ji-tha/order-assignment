# Module overview: Database engine and SQLAlchemy session configuration.
# Database engine and SQLAlchemy session configuration.
# Loads environment settings before creating the database engine.
# Uses DATABASE_URL or a local SQLite database by default.
# Enables SQLite foreign key enforcement on new connections.
# Defines the declarative base used by ORM models.
# Creates sessions that remain usable after commits.
# The get_db dependency closes each request session reliably.

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()
URL = os.getenv("DATABASE_URL", "sqlite:///./order_assignment.db")
engine = create_engine(URL, pool_pre_ping=True,
                       connect_args={"check_same_thread": False} if URL.startswith("sqlite") else {})

if URL.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def _fk(conn, _):
        conn.execute("PRAGMA foreign_keys=ON")

SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
