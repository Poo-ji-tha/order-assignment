# Module overview: Endpoints for hub coverage and postal code service areas.
# Endpoints for hub coverage and postal code service areas.
# Coverage rows connect hubs, postal codes, and service categories.
# Filtering and grouping helpers prepare table and map responses.
# Save and bulk operations validate partner and category relationships.
# Priority changes influence which eligible coverage is preferred.
# Spreadsheet endpoints support importing and exporting coverage.
# Map endpoints provide hub and postal coverage coordinates.

"""Hub coverage: which hub serves which postal code, per service category, with a priority."""
from fastapi import APIRouter, Depends, File, Form, Request, UploadFile
from sqlalchemy import select

from .. import models as m
from ..common import as_bool, audit, fail, get_or_404, ok, page, read_sheet, sheet_file
from ..db import get_db
from .catalog import progress_stream

router = APIRouter(prefix="/restcoverage")
HEADERS = ["Hub Name", "Postal Code", "Order Type", "Category", "Priority", "Active"]


def detail(c):
    pom, loc = c.category.mapping, c.postal.city
    return {"hubCoverageId": c.id, "serviceProviderHubId": c.hub_id, "postalCodeId": c.postal_code_id,
            "postalCode": c.postal.zip_code, "city": loc.name, "state": loc.state.name,
            "country": loc.state.country.name, "serviceProviderName": c.hub.partner.name,
            "hubName": c.hub.name, "hubAddress": c.hub.address, "hubPostalCode": c.hub.postal_code,
            "orderTypeId": pom.order_type_id, "orderTypeName": pom.order_type.order_type,
            "serviceCategoryId": c.service_category_id, "categoryName": c.category.category_type.name,
            "priority": c.priority, "active": c.active}


def filtered(db, request: Request):
    q = request.query_params
    rows = [(c, detail(c)) for c in db.scalars(select(m.Coverage).order_by(m.Coverage.id))]
    checks = {"partnerId": lambda c: c.hub.partner_id, "providerId": lambda c: c.hub.partner_id,
              "serviceProvider": lambda c: c.hub.partner_id, "hubId": lambda c: c.hub_id,
              "countryId": lambda c: c.postal.city.state.country_id, "stateId": lambda c: c.postal.city.state_id,
              "cityId": lambda c: c.postal.city_id, "postalCodeId": lambda c: c.postal_code_id,
              "orderTypeId": lambda c: c.category.mapping.order_type_id}
    for name, getter in checks.items():
        if q.get(name, "").isdigit():
            rows = [(c, d) for c, d in rows if getter(c) == int(q[name])]
    return [d for _, d in rows]


@router.get("/getcoverage/{page_no}/{page_size}")
def grid(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    """One table row per hub + postal code, with a column per order type and category."""
    grouped = {}
    for d in filtered(db, request):
        row = grouped.setdefault((d["serviceProviderHubId"], d["postalCodeId"]),
                                 {**d, "priorities": {}, "orderTypeActiveStatus": {}, "names": set()})
        key = f'{d["orderTypeName"]}.{d["categoryName"]}'
        row["priorities"][key] = d["priority"]
        row["orderTypeActiveStatus"][key] = d["active"]
        row["orderTypeActiveStatus"][d["orderTypeName"]] = (
            row["orderTypeActiveStatus"].get(d["orderTypeName"], False) or d["active"])
        row["names"].add(d["orderTypeName"])
    rows = []
    for row in grouped.values():
        row["orderTypes"] = ", ".join(sorted(row.pop("names")))
        rows.append(row)
    return page(rows, page_no, page_size, request)


@router.get("/getcoverage")
def flat(request: Request, db=Depends(get_db)):
    return ok(filtered(db, request))


@router.get("/getcoveragebyid/{ident}")
def by_id(ident: int, db=Depends(get_db)):
    return ok(detail(get_or_404(db, m.Coverage, ident)))


@router.get("/getcoveragebypostalcode/{zip_code}")
def by_postal(zip_code: str, db=Depends(get_db)):
    q = select(m.Coverage).join(m.PostalCode).where(m.PostalCode.zip_code == zip_code)
    return ok([detail(c) for c in db.scalars(q)])


def upsert(db, hub, postal, category, priority, active):
    if category.mapping.partner_id != hub.partner_id:
        fail("Service category and hub belong to different partners")
    if int(priority) < 1:
        fail("Priority must be a whole number greater than 0")
    row = db.scalar(select(m.Coverage).filter_by(hub_id=hub.id, postal_code_id=postal.id,
                                                  service_category_id=category.id))
    if not row:
        row = m.Coverage(hub_id=hub.id, postal_code_id=postal.id, service_category_id=category.id)
        db.add(row)
    row.priority, row.active = int(priority), active
    db.flush()


@router.post("/savecoveragebulk")
def save(body: dict, request: Request, db=Depends(get_db)):
    hub = get_or_404(db, m.Hub, body.get("serviceProviderHubId"))
    postal = db.scalar(select(m.PostalCode).filter_by(zip_code=str(body.get("postalCode", "")).strip()))
    if not postal:
        fail("Postal code not found. Add it on the Postal Code screen first")
    count = 0
    for order in body.get("orderTypes") or []:
        for item in order.get("categories") or []:
            category = get_or_404(db, m.ServiceCategory, item.get("serviceCategoryId"))
            upsert(db, hub, postal, category, item.get("priority"), body.get("active", True))
            count += 1
    if not count:
        fail("Enter a priority for at least one service category")
    audit(db, request, "Coverage", "UPDATE", f"{hub.name} / {postal.zip_code}")
    db.commit()
    return ok(message="Coverage saved successfully")


def _update(body, request, db):
    for item in body:
        row = get_or_404(db, m.Coverage, item.get("hubCoverageId"))
        value = item.get("priority", item.get("basicPriority"))
        if value is not None:
            if int(value) < 1:
                fail("Priority must be a whole number greater than 0")
            row.priority = int(value)
        row.active = item.get("active", row.active)
    audit(db, request, "Coverage", "BULK_UPDATE", f"{len(body)} rows")
    db.commit()
    return ok(message="Coverage updated successfully")


@router.post("/bulkupdate")
def bulk(body: list[dict], request: Request, db=Depends(get_db)):
    return _update(body, request, db)


@router.post("/updatepriority")
def priority(body: list[dict], request: Request, db=Depends(get_db)):
    return _update(body, request, db)


@router.get("/hubsbypartner/{ident}")
def partner_hubs(ident: int, db=Depends(get_db)):
    q = select(m.Hub).filter_by(partner_id=ident).order_by(m.Hub.name)
    return ok([{"id": h.id, "serviceProviderHubId": h.id, "hubName": h.name, "name": h.name}
               for h in db.scalars(q)])


@router.get("/ordertypesbyhub/{ident}")
def hub_orders(ident: int, db=Depends(get_db)):
    hub = get_or_404(db, m.Hub, ident)
    q = select(m.PartnerOrderMapping).filter_by(partner_id=hub.partner_id, active=True)
    return ok([{"orderTypeId": x.order_type_id, "orderTypeName": x.order_type.order_type,
                "partnerOrderMappingId": x.id} for x in db.scalars(q)])


@router.get("/servicecategories")
def categories(partnerId: int, orderTypeIds: str = "", db=Depends(get_db)):
    result = []
    for oid in [int(v) for v in orderTypeIds.split(",") if v.isdigit()]:
        pom = db.scalar(select(m.PartnerOrderMapping).filter_by(partner_id=partnerId, order_type_id=oid))
        if not pom:
            continue
        q = select(m.ServiceCategory).filter_by(mapping_id=pom.id)
        result.append({"orderTypeId": oid, "orderTypeName": pom.order_type.order_type,
                       "partnerOrderMappingId": pom.id,
                       "categories": [{"serviceCategoryId": s.id, "categoryTypeId": s.category_type_id,
                                       "categoryName": s.category_type.name,
                                       "generalPriority": s.general_priority, "active": s.active}
                                      for s in db.scalars(q)]})
    return ok(result)


@router.get("/coveragepoints")
def points(partnerId: int, hubId: int | None = None, db=Depends(get_db)):
    q = select(m.Coverage).join(m.Hub).where(m.Hub.partner_id == partnerId, m.Coverage.active)
    if hubId:
        q = q.where(m.Coverage.hub_id == hubId)
    found = {(c.hub_id, c.postal_code_id): {"latitude": c.postal.latitude, "longitude": c.postal.longitude,
                                           "postalCode": c.postal.zip_code, "hubId": c.hub_id,
                                           "hubName": c.hub.name, "city": c.postal.city.name}
             for c in db.scalars(q)}
    return ok(list(found.values()))


def cells(d):
    return [d["hubName"], d["postalCode"], d["orderTypeName"], d["categoryName"], d["priority"], d["active"]]


@router.get("/export")
def export(request: Request, exportType: str = "XLSX", db=Depends(get_db)):
    return sheet_file(HEADERS, [cells(d) for d in filtered(db, request)], "coverage", exportType)


@router.get("/exportemptytemplate")
def template():
    return sheet_file(HEADERS, [], "coverage_template")


@router.post("/batchupdate")
def batch(request: Request, file: UploadFile = File(...), serviceProvider: str = Form(""), db=Depends(get_db)):
    errors, count = [], 0
    for line, r in read_sheet(file.file.read()):
        hub = db.scalar(select(m.Hub).filter_by(name=r.get("Hub Name")))
        postal = db.scalar(select(m.PostalCode).filter_by(zip_code=r.get("Postal Code")))
        category = None
        if hub:
            q = select(m.ServiceCategory).join(m.PartnerOrderMapping).join(m.OrderType).join(
                m.CategoryType, m.ServiceCategory.category_type_id == m.CategoryType.id).where(
                m.PartnerOrderMapping.partner_id == hub.partner_id, m.OrderType.order_type == r.get("Order Type"),
                m.CategoryType.name == r.get("Category"))
            category = db.scalar(q)
        priority = r.get("Priority", "")
        problem = ("Unknown hub" if not hub else "Unknown postal code" if not postal
                   else "Order type / category not set up for this partner" if not category
                   else "Priority must be a positive whole number"
                   if not (priority.isdigit() and int(priority) > 0) else
                   "Hub belongs to another provider"
                   if serviceProvider.isdigit() and hub.partner_id != int(serviceProvider) else None)
        if problem:
            errors.append([line, problem])
            continue
        upsert(db, hub, postal, category, priority, as_bool(r.get("Active", True)))
        count += 1
    if errors:
        db.rollback()
        report = sheet_file(["Row", "Error"], errors, "coverage_errors")
        report.status_code = 422
        return report
    audit(db, request, "Coverage", "IMPORT", f"{count} rows")
    db.commit()
    return sheet_file(["Result"], [[f"{count} rows imported"]], "coverage_import_result")


@router.get("/progress")
def progress():
    return progress_stream()
