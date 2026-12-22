# Module overview: Local database initialization and starter data creation.
# Local database initialization and starter data creation.
# Creates any missing tables using the shared SQLAlchemy metadata.
# Stops without changes when the database already contains users.
# Builds a starter administrator and the standard authorization roles.
# Adds sample geography, providers, hubs, services, and coverage.
# Creates built-in parameters and a default versioned algorithm profile.
# ADMIN_EMAIL and ADMIN_PASSWORD configure the initial administrator.

"""Creates the tables and loads an admin user plus sample data.  Run:  python -m app.seed"""
import os
from types import SimpleNamespace

from dotenv import load_dotenv
from sqlalchemy import select

from . import models as m
from .auth import hash_password
from .db import Base, SessionLocal, engine
from .routers.algorithm import snapshot


def seed():
    load_dotenv()
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        if db.scalar(select(m.User)):
            print("Database already has data - nothing to do.")
            return
        email = os.getenv("ADMIN_EMAIL", "admin@example.com").lower()
        roles = [m.Role(name=n) for n in ("SUPER_ADMIN", "OA_ADMIN", "OA_EDITOR", "OA_VIEWER")]
        admin = m.User(username=email, name="Administrator", company_name="My Company",
                       password_hash=hash_password(os.getenv("ADMIN_PASSWORD", "Admin@123")), roles=roles[:2])
        us = m.Country(name="United States", code="US")
        texas = m.State(country=us, name="Texas", code="TX")
        austin = m.City(state=texas, name="Austin")
        zips = [m.PostalCode(city=austin, zip_code=z, latitude=a, longitude=b) for z, a, b in
                (("78701", 30.2711, -97.7437), ("78704", 30.2430, -97.7656), ("78758", 30.3764, -97.7078))]
        install = m.OrderType(order_type="Installation", sfdc_condition="installation")
        basic = m.CategoryType(order_type=install, name="Basic")
        db.add_all([admin, *roles, *zips, basic])
        for name, hub_name, zip_code, rank in (("Sample Logistics", "SL-Austin-North", "78758", 2),
                                               ("Demo Freight", "DF-Austin-South", "78704", 1)):
            partner = m.Partner(name=name, partner_type="3PL")
            pom = m.PartnerOrderMapping(partner=partner, order_type=install)
            hub = m.Hub(partner=partner, name=hub_name, address="Austin, TX", postal_code=zip_code)
            category = m.ServiceCategory(mapping=pom, category_type=basic, general_priority=rank)
            db.add_all([m.HubOrderType(hub=hub, mapping=pom, min_capacity=0, max_capacity=25),
                        m.Warranty(partner=partner, entitlement_type="Standard Warranty")])
            db.add_all([m.Coverage(hub=hub, postal=z, category=category, priority=rank) for z in zips])
        db.add(m.ServiceType(product_type="Trainer", order_type="Installation", service_type="Standard",
                             service_category="Basic"))
        db.add(m.ServiceClassification(order_type=install, classification_name="Standard Install"))
        params = []
        for name, direction, weight in (("PRIORITY", "minimum", 60), ("DISTANCE", "minimum", 40)):
            d = m.ParameterDefinition(name=name, data_type="number", direction=direction,
                                      description=f"Built-in {name.lower()} score")
            model = m.ParameterModel(name=f"Built-in {name.title()}", definition=d, technology="INTERNAL",
                                     http_method="GET", module_url="internal")
            db.add(model)
            params.append(m.ProfileParameter(definition=d, model=model, weight=weight, priority=len(params) + 1))
        profile = m.Profile(name="Default Installation", order_type=install, is_default=True,
                            running_version=0, parameters=params)
        db.add(profile)
        fake_request = SimpleNamespace(state=SimpleNamespace(user=admin))
        snapshot(db, profile, fake_request, "Initial version")
        db.commit()
        print(f"Done. Log in with {email}")


if __name__ == "__main__":
    seed()
