# Module overview: Endpoints and pipeline logic for order assignment execution.
# Endpoints and pipeline logic for order assignment execution.
# Validates incoming order data against configured master records.
# Selects an active algorithm profile using geographic match specificity.
# Resolves service categories and candidate hubs from configured coverage.
# Applies scoring parameters and assembles a step-by-step trace.
# Persists request and result details in assignment history.
# Provides manual trigger, replay, trace, listing, and export operations.

"""Order assignment engine, dry-run trace and assignment log.

Steps: pick a profile -> find hubs covering the postal code -> apply filters -> score -> pick winner.
Lowest score wins. Adjust the rules here to match your business logic.
"""
import json
import math
from datetime import datetime

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select

from .. import models as m
from ..common import audit, fail, get_or_404, ok, page, sheet_file
from ..db import get_db

router = APIRouter()


def km(a, b):
    if None in (a.latitude, a.longitude, b.latitude, b.longitude):
        return None
    la1, lo1, la2, lo2 = map(math.radians, (a.latitude, a.longitude, b.latitude, b.longitude))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def match_level(profile, postal):
    """0 = default, 1..4 = country/state/city/postal match, None = does not apply."""
    if not profile.conditions:
        return 0 if profile.is_default else None
    if not postal:
        return None
    best = None
    for c in profile.conditions:
        pairs = [(c.country_id, postal.city.state.country_id), (c.state_id, postal.city.state_id),
                 (c.city_id, postal.city_id), (c.postal_code_id, postal.id)]
        given = [(i, want == have) for i, (want, have) in enumerate(pairs, start=1) if want]
        if given and all(match for _, match in given):
            best = max(best or 0, given[-1][0])
    return best if best is not None else (0 if profile.is_default else None)


def run(db, req, user):
    steps, stamp = [], datetime.utcnow().isoformat() + "Z"
    result = {"source": "MANUAL", "orderId": req.get("orderId"), "orderNumber": req.get("orderId"),
              "orderType": req.get("orderType"), "serviceType": req.get("serviceType"),
              "productType": req.get("productType"), "orderWarranty": req.get("claimOrderType"),
              "sfdcOrderLink": req.get("sfdcOrderLink"), "triggeredBy": user, "triggeredAt": stamp,
              "status": "FAILED", "traceSteps": steps, "hubCandidates": [], "error": None}

    def step(name, detail, status="SUCCESS"):
        steps.append({"stepNumber": len(steps) + 1, "stepName": name, "stepStatus": status,
                      "stepDetail": detail if isinstance(detail, str) else json.dumps(detail), "createdAt": stamp})

    def stop(code, message):
        step(code.replace("_", " ").title(), message, "FAILED")
        result["error"] = {"errorStatus": code, "errorMessage": message}
        return result

    wanted = str(req.get("orderType") or "").lower()
    order = next((o for o in db.scalars(select(m.OrderType).where(m.OrderType.active))
                  if wanted in (o.order_type.lower(), (o.sfdc_condition or "").lower())), None)
    if not order:
        return stop("ORDER_TYPE_NOT_FOUND", f"No active order type matches '{req.get('orderType')}'")
    result["orderType"] = order.order_type
    step("Order Type", {"orderType": order.order_type})

    postal = db.scalar(select(m.PostalCode).filter_by(zip_code=str(req.get("shippingPostalCode") or "").strip()))
    if not postal:
        return stop("POSTAL_CODE_NOT_FOUND", f"Postal code '{req.get('shippingPostalCode')}' is not set up")
    result["customerPostalCode"] = {"id": postal.id, "zipCode": postal.zip_code, "cityId": postal.city_id,
                                    "stateId": postal.city.state_id, "countryId": postal.city.state.country_id,
                                    "cityName": postal.city.name, "stateName": postal.city.state.name,
                                    "countryName": postal.city.state.country.name,
                                    "latitude": postal.latitude, "longitude": postal.longitude}
    step("Postal Code", {"zipCode": postal.zip_code, "city": postal.city.name})

    levels = {0: "Default", 1: "Country", 2: "State", 3: "City", 4: "Postal Code"}
    profiles = db.scalars(select(m.Profile).filter_by(order_type_id=order.id, active=True)).all()
    matches = [(match_level(p, postal), p) for p in profiles]
    usable = sorted([x for x in matches if x[0] is not None], key=lambda x: (-x[0], x[1].id))
    chosen_level, profile = usable[0] if usable else (None, None)
    result["profileSelection"] = {
        "winnerProfileId": profile.id if profile else None, "winnerProfileName": profile.name if profile else None,
        "winnerProfileVersion": profile.running_version if profile else None,
        "winnerMatchLevel": chosen_level, "winnerMatchLevelName": levels.get(chosen_level),
        "candidates": [{"profileId": p.id, "profileName": p.name, "matchLevel": lv, "matchLevelName": levels.get(lv),
                        "isDefault": p.is_default, "selected": p is profile} for lv, p in matches]}
    if not profile:
        return stop("NO_PROFILE", f"No active algorithm profile for {order.order_type}")
    step("Profile Selection", {"profile": profile.name, "match": levels[chosen_level]})

    services = {s.strip().lower() for s in str(req.get("serviceType") or "").split("|") if s.strip()}
    category = next((t.service_category for t in db.scalars(select(m.ServiceType).where(m.ServiceType.active))
                     if t.product_type.lower() == str(req.get("productType") or "").lower()
                     and t.order_type.lower() == order.order_type.lower()
                     and t.service_type.lower() in services), None)
    result["serviceCategory"] = category
    step("Service Category", category or "No service type rule matched; all categories are considered",
         "SUCCESS" if category else "SKIPPED")

    rows = db.scalars(select(m.Coverage).where(m.Coverage.postal_code_id == postal.id, m.Coverage.active)).all()
    rows = [c for c in rows if c.hub.active and c.hub.partner.active and c.category.active
            and c.category.mapping.active and c.category.mapping.order_type_id == order.id
            and (not category or c.category.category_type.name == category)]
    step("Coverage", f"{len({c.hub_id for c in rows})} hub(s) cover this postal code")

    claim = req.get("claimOrderType")
    if claim and db.scalar(select(m.Warranty).filter_by(entitlement_type=claim)):
        allowed = set(db.scalars(select(m.Warranty.partner_id).filter_by(entitlement_type=claim, active=True)))
        rows = [c for c in rows if c.hub.partner_id in allowed]
        step("Warranty Filter", f"{len({c.hub_id for c in rows})} hub(s) entitled to {claim}")

    # A hub with a capacity entry for this order type must be active there and below its daily maximum.
    day = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    kept = []
    for c in rows:
        cap = db.scalar(select(m.HubOrderType).filter_by(hub_id=c.hub_id, mapping_id=c.category.mapping_id))
        used = len(db.scalars(select(m.AssignmentLog.id).where(
            m.AssignmentLog.hub_name == c.hub.name, m.AssignmentLog.created_at >= day)).all()) if cap else 0
        if not cap or (cap.active and (not cap.max_capacity or used < cap.max_capacity)):
            kept.append(c)
    step("Capacity Filter", f"{len({c.hub_id for c in kept})} hub(s) have capacity")
    best = {}
    for c in kept:
        if c.hub_id not in best or c.priority < best[c.hub_id].priority:
            best[c.hub_id] = c
    if not best:
        return stop("NO_HUB_AVAILABLE", "No active hub can take this order")

    weights = {x.definition.name.upper(): x.weight for x in profile.parameters if not x.definition.use_as_filter}
    weights = {k: v for k, v in weights.items() if k in ("PRIORITY", "DISTANCE") and v > 0} or {"PRIORITY": 100}
    raw = {}
    for hub_id, c in best.items():
        hub_postal = db.scalar(select(m.PostalCode).filter_by(zip_code=c.hub.postal_code or ""))
        distance = km(hub_postal, postal) if hub_postal else None
        raw[hub_id] = {"PRIORITY": c.priority, "DISTANCE": None if distance is None else round(distance, 2)}
    peak = {k: max((r[k] or 0 for r in raw.values()), default=0) or 1 for k in weights}
    candidates = []
    for hub_id, c in best.items():
        score = sum(w * (1 if raw[hub_id][k] is None else raw[hub_id][k] / peak[k]) for k, w in weights.items())
        candidates.append({"hubId": hub_id, "hubName": c.hub.name, "partnerId": c.hub.partner_id,
                           "partnerName": c.hub.partner.name, "isWinner": False,
                           "rawScores": {k: v for k, v in raw[hub_id].items() if v is not None},
                           "finalScore": round(score / sum(weights.values()) * 100, 2)})
    candidates.sort(key=lambda x: (x["finalScore"], x["hubId"]))
    candidates[0]["isWinner"] = True
    result.update(hubCandidates=candidates, status="SUCCESS",
                  winner={k: candidates[0][k] for k in ("hubId", "hubName", "partnerId", "partnerName", "finalScore")})
    step("Scoring", {"weights": weights, "winner": candidates[0]["hubName"]})
    return result


def save_log(db, req, result):
    winner, error = result.get("winner") or {}, result.get("error") or {}
    db.add(m.AssignmentLog(order_id=req.get("orderId"), request=req, result=result,
                           partner_id=winner.get("partnerId"), hub_name=winner.get("hubName"),
                           error_status=error.get("errorStatus"), error_message=error.get("errorMessage")))


@router.post("/assignment/trigger")
def trigger(body: dict, request: Request, dryRun: bool = True, db=Depends(get_db)):
    if not str(body.get("orderId") or "").strip():
        fail("Order ID is required")
    result = run(db, body, request.state.user.username)
    if not dryRun:
        save_log(db, body, result)
        audit(db, request, "Assignment", "CREATE", body["orderId"])
        db.commit()
    return ok(result)


def latest(db, order_id):
    q = select(m.AssignmentLog).filter_by(order_id=order_id).order_by(m.AssignmentLog.id.desc())
    return db.scalars(q).first() or fail("No assignment found for this order", 404)


@router.post("/assignment/reprocess/{order_id}")
def reprocess(order_id: str, request: Request, db=Depends(get_db)):
    req = latest(db, order_id).request
    result = run(db, req, request.state.user.username)
    save_log(db, req, result)
    audit(db, request, "Assignment", "REPROCESS", order_id)
    db.commit()
    return ok(result, "Order re-processed")


def log_row(db, x):
    r, req = x.result, x.request
    postal = r.get("customerPostalCode") or {}
    partner = db.get(m.Partner, x.partner_id) if x.partner_id else None
    return {"id": x.id, "orderId": x.order_id, "orderNumber": x.order_id, "orderDate": x.created_at.isoformat() + "Z",
            "orderType": r.get("orderType"), "orderWarranty": r.get("orderWarranty"),
            "serviceType": r.get("serviceType"), "productType": r.get("productType"),
            "serviceCategory": r.get("serviceCategory"), "countryName": req.get("shippingCountry") or postal.get("countryName"),
            "stateName": req.get("shippingState") or postal.get("stateName"), "cityName": req.get("shippingCity") or postal.get("cityName"),
            "customerPostalCode": {"zipCode": postal.get("zipCode") or req.get("shippingPostalCode")},
            "partnerAssigned": {"id": partner.id, "name": partner.name} if partner else None,
            "partnerHubAssigned": x.hub_name,
            "profileUsed": (r.get("profileSelection") or {}).get("winnerProfileName"),
            "errorStatus": x.error_status, "errorMessage": x.error_message, "sfdcOrderLink": r.get("sfdcOrderLink")}


def logs(db):
    return [log_row(db, x) for x in db.scalars(select(m.AssignmentLog).order_by(m.AssignmentLog.id.desc()))]


@router.get("/assignmentlog/showdata/{page_no}/{page_size}")
def log_page(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    return page(logs(db), page_no, page_size, request)


@router.get("/assignmentlog/getbyid/{ident}")
def log_one(ident: int, db=Depends(get_db)):
    return ok(log_row(db, get_or_404(db, m.AssignmentLog, ident)))


@router.get("/assignmentlog/trace/{order_id}")
def trace(order_id: str, db=Depends(get_db)):
    return ok(latest(db, order_id).result)


@router.get("/assignmentlog/export")
def export(format: str = "XLSX", db=Depends(get_db)):
    rows = logs(db)
    headers = [k for k in (rows[0] if rows else {"orderNumber": 0})]
    return sheet_file(headers, [[r[k] for k in headers] for r in rows], "assignment_log", format)
