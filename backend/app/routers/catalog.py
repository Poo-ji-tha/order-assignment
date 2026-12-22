# Module overview: Master data endpoints and reusable catalog serializers.
# Master data endpoints and reusable catalog serializers.
# Serializers convert ORM records into the frontend API data shape.
# Shared registration helpers build list, detail, save, and export routes.
# Save handlers validate references and apply entity-specific field rules.
# Lookup endpoints populate dependent selectors in administration forms.
# Bulk operations support hub and related catalog maintenance.
# Audit and dashboard helpers expose operational change information.

"""Master data screens. register() gives each one list / get / save / export endpoints."""
import asyncio

from fastapi import APIRouter, Depends, File, Request, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select

from .. import models as m
from ..common import (as_bool, audit, export_dicts, fail, get_or_404, ok, page, read_sheet, ref, required,
                      sheet_file)
from ..db import get_db

router = APIRouter()


# ---------- serializers: field names match what the React screens read ----------
def country(x): return {"id": x.id, "name": x.name, "code": x.code}
def state(x): return {"id": x.id, "name": x.name, "code": x.code, "countryId": x.country_id,
                      "countryName": x.country.name}
def city(x): return {"id": x.id, "name": x.name, "stateId": x.state_id, "stateName": x.state.name,
                     "countryId": x.state.country_id, "countryName": x.state.country.name}
def postal(x): return {"id": x.id, "zipCode": x.zip_code, "latitude": x.latitude, "longitude": x.longitude,
                       "cityId": x.city_id, "cityName": x.city.name, "stateId": x.city.state_id,
                       "stateName": x.city.state.name, "countryId": x.city.state.country_id,
                       "countryName": x.city.state.country.name}
def partner(x): return {"id": x.id, "name": x.name, "partnerType": x.partner_type, "active": x.active}
def hub(x): return {"id": x.id, "name": x.name, "address": x.address, "postalCode": x.postal_code,
                    "active": x.active, "partner": partner(x.partner)}
def order_type(x): return {"id": x.id, "orderType": x.order_type, "sfdcCondition": x.sfdc_condition,
                           "profile": None, "active": x.active}
def mapping(x): return {"id": x.id, "active": x.active, "partner": partner(x.partner),
                        "sfdcOrder": order_type(x.order_type)}
def hub_order(x): return {"id": x.id, "hubId": x.hub_id, "hubName": x.hub.name,
                          "partnerName": x.hub.partner.name, "orderTypeName": x.mapping.order_type.order_type,
                          "partnerOrderMappingId": x.mapping_id, "minCapacity": x.min_capacity,
                          "maxCapacity": x.max_capacity, "active": x.active}
def category_type(x): return {"id": x.id, "name": x.name, "active": x.active, "orderType": order_type(x.order_type)}
def service_category(x): return {"id": x.id, "active": x.active, "generalPriority": x.general_priority,
                                 "partnerOrderMapping": mapping(x.mapping),
                                 "categoryType": category_type(x.category_type)}
def service_type(x): return {"id": x.id, "productType": x.product_type, "orderType": x.order_type,
                             "serviceType": x.service_type, "serviceCategory": x.service_category,
                             "active": x.active}
def classification(x): return {"id": x.id, "classificationName": x.classification_name, "active": x.active,
                               "orderType": order_type(x.order_type)}
def class_map(x): return {"id": x.id, "active": x.active, "partnerOrderMapping": mapping(x.mapping),
                          "serviceClassification": classification(x.classification)}
def warranty(x): return {"id": x.id, "active": x.active, "partner": partner(x.partner),
                         "warrantyEntitlementType": x.entitlement_type}
def definition(x): return {"id": x.id, "name": x.name, "key": x.name.strip().upper().replace(" ", "_"),
                           "dataType": x.data_type, "useAsFilter": x.use_as_filter, "direction": x.direction,
                           "description": x.description}


def model_dict(db, x):
    used = db.scalar(select(func.count()).select_from(m.ProfileParameter).where(m.ProfileParameter.model_id == x.id))
    return {"id": x.id, "name": x.name, "parameterDefinitionId": x.definition_id,
            "parameterDefinitionName": x.definition.name, "technology": x.technology,
            "modelHttpType": x.http_method, "moduleUrl": x.module_url,
            "requestBodyTemplate": x.request_body_template, "responseBodyTemplate": x.response_body_template,
            "responseExtractPath": x.response_extract_path, "usedBy": used}


def all_rows(db, model, serialize):
    return [serialize(x) for x in db.scalars(select(model).order_by(model.id.desc()))]


def register(prefix, model, serialize, apply, show="showdata", get="getbyid", wrap=None, export=False):
    label = model.__name__

    def listing(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
        return page(all_rows(db, model, serialize), page_no, page_size, request)

    def one(ident: int, db=Depends(get_db)):
        data = serialize(get_or_404(db, model, ident))
        return ok({wrap: data} if wrap else data)

    def save(body: dict, request: Request, db=Depends(get_db)):
        obj = get_or_404(db, model, body["id"]) if body.get("id") else model()
        action = "UPDATE" if body.get("id") else "CREATE"
        with db.no_autoflush:
            apply(db, obj, body)
        db.add(obj)
        db.flush()
        db.refresh(obj)
        audit(db, request, label, action, f"#{obj.id}")
        db.commit()
        return ok(serialize(obj), f"{label} saved successfully")

    def download(exportType: str = "XLSX", db=Depends(get_db)):
        return export_dicts(all_rows(db, model, serialize), prefix.strip("/"), exportType)

    router.get(f"{prefix}/{show}/{{page_no}}/{{page_size}}")(listing)
    router.get(f"{prefix}/{get}/{{ident}}")(one)
    router.post(f"{prefix}/save")(save)
    if export:
        router.get(f"{prefix}/export")(download)


# ---------- save rules ----------
def set_country(db, o, b):
    o.name, o.code = required(b.get("name"), "Name"), required(b.get("code"), "Code").upper()


def set_state(db, o, b):
    o.name, o.code = required(b.get("name"), "Name"), b.get("code")
    o.country = get_or_404(db, m.Country, b.get("countryId"))


def set_city(db, o, b):
    o.name = required(b.get("name"), "Name")
    o.state = get_or_404(db, m.State, b.get("stateId"))


def set_postal(db, o, b):
    o.zip_code = required(b.get("zipCode"), "Postal code")
    o.city = get_or_404(db, m.City, b.get("cityId"))
    for field in ("latitude", "longitude"):
        value = b.get(field)
        setattr(o, field, float(value) if value not in (None, "") else None)


def set_partner(db, o, b):
    o.name, o.partner_type = required(b.get("name"), "Name"), b.get("partnerType")
    o.active = b.get("active", True)


def set_hub(db, o, b):
    o.name = required(b.get("name"), "Hub name")
    o.partner = get_or_404(db, m.Partner, ref(b, "partner"))
    o.address, o.postal_code, o.active = b.get("address"), b.get("postalCode"), b.get("active", True)


def set_order_type(db, o, b):
    o.order_type = required(b.get("orderType"), "Order type")
    o.sfdc_condition, o.active = b.get("sfdcCondition"), b.get("active", True)


def set_mapping(db, o, b):
    o.partner = get_or_404(db, m.Partner, ref(b, "partner"))
    o.order_type = get_or_404(db, m.OrderType, ref(b, "sfdcOrder"))
    o.active = b.get("active", True)


def set_hub_order(db, o, b):
    o.hub = get_or_404(db, m.Hub, ref(b, "hub"))
    o.mapping = get_or_404(db, m.PartnerOrderMapping, ref(b, "partnerOrderMapping"))
    if o.hub.partner_id != o.mapping.partner_id:
        fail("Hub and order type belong to different partners")
    o.min_capacity, o.max_capacity = int(b.get("minCapacity") or 0), int(b.get("maxCapacity") or 0)
    if o.min_capacity < 0 or o.max_capacity < o.min_capacity:
        fail("Max capacity must be greater than or equal to min capacity")
    o.active = b.get("active", True)


def set_category_type(db, o, b):
    o.name = required(b.get("name"), "Name")
    value = b.get("orderType")
    o.order_type = get_or_404(db, m.OrderType, value.get("id") if isinstance(value, dict) else value)
    o.active = b.get("active", True)


def set_service_category(db, o, b):
    o.mapping = get_or_404(db, m.PartnerOrderMapping, ref(b, "partnerOrderMapping"))
    o.category_type = get_or_404(db, m.CategoryType, ref(b, "categoryType"))
    o.general_priority, o.active = int(b.get("generalPriority") or 1), b.get("active", True)


def set_service_type(db, o, b):
    o.product_type = required(b.get("productType"), "Product type")
    o.order_type = required(b.get("orderType"), "Order type")
    o.service_type = required(b.get("serviceType"), "Service type")
    o.service_category, o.active = b.get("serviceCategory"), b.get("active", True)


def set_classification(db, o, b):
    o.classification_name = required(b.get("classificationName"), "Classification name")
    o.order_type = get_or_404(db, m.OrderType, ref(b, "orderType"))
    o.active = b.get("active", True)


def set_definition(db, o, b):
    o.name, o.data_type = required(b.get("name"), "Name"), b.get("dataType")
    o.use_as_filter = bool(b.get("useAsFilter"))
    o.direction, o.description = b.get("direction"), b.get("description")


def set_model(db, o, b):
    o.name = required(b.get("name"), "Name")
    o.definition = get_or_404(db, m.ParameterDefinition, b.get("parameterDefinitionId"))
    o.technology, o.http_method, o.module_url = b.get("technology"), b.get("modelHttpType"), b.get("moduleUrl")
    o.request_body_template, o.response_body_template = b.get("requestBodyTemplate"), b.get("responseBodyTemplate")
    o.response_extract_path = b.get("responseExtractPath")


register("/country", m.Country, country, set_country)
register("/state", m.State, state, set_state)
register("/city", m.City, city, set_city)
register("/postalcode", m.PostalCode, postal, set_postal)
register("/partner", m.Partner, partner, set_partner, export=True)
register("/hub", m.Hub, hub, set_hub, wrap="hub")
register("/ordertype", m.OrderType, order_type, set_order_type, show="getordertype", get="getorderbyid")
register("/map", m.PartnerOrderMapping, mapping, set_mapping, export=True)
register("/huborderttype", m.HubOrderType, hub_order, set_hub_order)
register("/categorytype", m.CategoryType, category_type, set_category_type)
register("/servicecategory", m.ServiceCategory, service_category, set_service_category, export=True)
register("/servicetype", m.ServiceType, service_type, set_service_type, export=True)
register("/serviceclassification", m.ServiceClassification, classification, set_classification)
register("/parameterdefinitions", m.ParameterDefinition, definition, set_definition)


# ---------- drop-down lists ----------
@router.get("/country/list")
def countries(db=Depends(get_db)):
    return ok([country(x) for x in db.scalars(select(m.Country).order_by(m.Country.name))])


@router.get("/state/list/{ident}")
def states(ident: int, db=Depends(get_db)):
    return ok([state(x) for x in db.scalars(select(m.State).where(m.State.country_id == ident))])


@router.get("/city/list/{ident}")
def cities(ident: int, db=Depends(get_db)):
    return ok([city(x) for x in db.scalars(select(m.City).where(m.City.state_id == ident))])


@router.get("/postalcode/list/{ident}")
def postals(ident: int, db=Depends(get_db)):
    return ok([postal(x) for x in db.scalars(select(m.PostalCode).where(m.PostalCode.city_id == ident))])


@router.get("/partner/list")
def partners(db=Depends(get_db)):
    return ok([partner(x) for x in db.scalars(select(m.Partner).order_by(m.Partner.name))])


@router.get("/map/list")
def map_lists(db=Depends(get_db)):
    return ok({"PartnerList": all_rows(db, m.Partner, partner), "OrderTypeList": all_rows(db, m.OrderType, order_type)})


@router.get("/map/getordersbypartner/{ident}")
def orders_by_partner(ident: int, db=Depends(get_db)):
    q = select(m.PartnerOrderMapping).where(m.PartnerOrderMapping.partner_id == ident, m.PartnerOrderMapping.active)
    return ok([order_type(x.order_type) for x in db.scalars(q)])


@router.get("/map/getmapping/{partner_id}/{order_id}")
def get_mapping(partner_id: int, order_id: int, db=Depends(get_db)):
    q = select(m.PartnerOrderMapping).filter_by(partner_id=partner_id, order_type_id=order_id)
    found = db.scalar(q)
    return ok(mapping(found)) if found else fail("No mapping for this partner and order type", 404)


@router.get("/categorytype/list/{ident}")
def category_list(ident: int, db=Depends(get_db)):
    q = select(m.CategoryType).where(m.CategoryType.order_type_id == ident, m.CategoryType.active)
    return ok([category_type(x) for x in db.scalars(q)])


@router.delete("/categorytype/delete/{ident}")
def category_delete(ident: int, request: Request, db=Depends(get_db)):
    db.delete(get_or_404(db, m.CategoryType, ident))
    audit(db, request, "CategoryType", "DELETE", f"#{ident}")
    db.commit()
    return ok(message="Category type deleted")


@router.get("/servicecategory/list")
def category_names(db=Depends(get_db)):
    names = sorted({x.name for x in db.scalars(select(m.CategoryType))})
    return ok({"ServiceCategoryArrayList": names})


@router.get("/servicecategory/generalprioritylist")
def priority_list():
    return ok(list(range(1, 11)))


@router.get("/servicecategory/editgpriority")
def edit_priority(db=Depends(get_db)):
    return ok({"serviceCategoryList": all_rows(db, m.ServiceCategory, service_category),
               "generalPriorityList": list(range(1, 11))})


@router.post("/servicecategory/updatepriority")
def update_priority(body: list[dict], request: Request, db=Depends(get_db)):
    for item in body:
        get_or_404(db, m.ServiceCategory, item.get("id")).general_priority = int(item.get("generalPriority") or 1)
    audit(db, request, "ServiceCategory", "UPDATE", f"priority of {len(body)} rows")
    db.commit()
    return ok(message="Priorities updated")


@router.get("/servicetype/list")
def service_type_lookups(db=Depends(get_db)):
    types = db.scalars(select(m.ServiceType)).all()
    return ok({"productTypeList": sorted({t.product_type for t in types}),
               "serviceCategoryList": sorted({c.name for c in db.scalars(select(m.CategoryType))}),
               "orderTypeList": all_rows(db, m.OrderType, order_type)})


@router.get("/assignment/list")
def product_types(db=Depends(get_db)):
    return ok(sorted(set(db.scalars(select(m.ServiceType.product_type)))))


# ---------- service classification mapping ----------
@router.get("/serviceclassificationmapping/showdata/{page_no}/{page_size}")
def class_maps(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    return page(all_rows(db, m.ClassificationMapping, class_map), page_no, page_size, request)


@router.get("/serviceclassificationmapping/getbyid/{ident}")
def class_map_one(ident: int, db=Depends(get_db)):
    return ok(class_map(get_or_404(db, m.ClassificationMapping, ident)))


@router.get("/serviceclassificationmapping/bypartnerordermapping/{ident}")
def checklist(ident: int, db=Depends(get_db)):
    pom = get_or_404(db, m.PartnerOrderMapping, ident)
    saved = {x.classification_id: x for x in db.scalars(select(m.ClassificationMapping).filter_by(mapping_id=ident))}
    q = select(m.ServiceClassification).filter_by(order_type_id=pom.order_type_id)
    return ok([{"serviceClassificationId": c.id, "classificationName": c.classification_name,
                "classificationActive": c.active, "mappingId": saved[c.id].id if c.id in saved else None,
                "enabled": c.id in saved and saved[c.id].active} for c in db.scalars(q)])


@router.post("/serviceclassificationmapping/save")
def class_map_save(body: dict, request: Request, db=Depends(get_db)):
    pom = get_or_404(db, m.PartnerOrderMapping, body.get("partnerOrderMappingId"))
    wanted = set(body.get("classificationIds") or [])
    saved = {x.classification_id: x for x in db.scalars(select(m.ClassificationMapping).filter_by(mapping_id=pom.id))}
    for cid, row in saved.items():
        row.active = cid in wanted
    for cid in wanted - saved.keys():
        get_or_404(db, m.ServiceClassification, cid)
        db.add(m.ClassificationMapping(mapping_id=pom.id, classification_id=cid))
    audit(db, request, "ClassificationMapping", "UPDATE", f"mapping #{pom.id}")
    db.commit()
    return ok(message="Service classification mapping saved")


# ---------- warranty entitlement ----------
@router.get("/restwarranty/warrantyentitlementdata/{page_no}/{page_size}")
def warranties(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    return page(all_rows(db, m.Warranty, warranty), page_no, page_size, request)


@router.get("/restwarranty/list")
def warranty_lists(db=Depends(get_db)):
    types = {"Standard Warranty", "Extended Warranty", "Out of Warranty"}
    types |= set(db.scalars(select(m.Warranty.entitlement_type)))
    return ok({"PartnerList": all_rows(db, m.Partner, partner), "WarrantyEntitlementList": sorted(types)})


@router.get("/restwarranty/getbyid/{ident}")
def warranty_one(ident: int, db=Depends(get_db)):
    return ok(warranty(get_or_404(db, m.Warranty, ident)))


@router.post("/restwarranty/save")
def warranty_save(body: dict, request: Request, db=Depends(get_db)):
    row = get_or_404(db, m.Warranty, body.get("id"))
    row.partner_id = get_or_404(db, m.Partner, ref(body, "partner")).id
    row.entitlement_type = required(body.get("warrantyEntitlementType"), "Warranty type")
    row.active = body.get("active", True)
    audit(db, request, "Warranty", "UPDATE", f"#{row.id}")
    db.commit()
    return ok(message="Warranty entitlement saved")


@router.post("/restwarranty/addnew")
def warranty_add(body: dict, request: Request, db=Depends(get_db)):
    pid = get_or_404(db, m.Partner, ref(body, "partner")).id
    types = body.get("warrantyList") or fail("Select at least one warranty type")
    for kind in types:
        row = db.scalar(select(m.Warranty).filter_by(partner_id=pid, entitlement_type=kind))
        if not row:
            row = m.Warranty(partner_id=pid, entitlement_type=kind)
            db.add(row)
        row.active = body.get("active", True)
    audit(db, request, "Warranty", "CREATE", f"partner #{pid}")
    db.commit()
    return ok(message="Warranty entitlement saved")


@router.get("/restwarranty/export")
def warranty_export(exportType: str = "XLSX", db=Depends(get_db)):
    return export_dicts(all_rows(db, m.Warranty, warranty), "warranty_entitlements", exportType)


# ---------- parameter models ----------
@router.get("/parametermodel/showdata/{page_no}/{page_size}")
def model_page(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    return page(all_rows(db, m.ParameterModel, lambda x: model_dict(db, x)), page_no, page_size, request)


@router.get("/parametermodel/getbyid/{ident}")
def model_one(ident: int, db=Depends(get_db)):
    return ok(model_dict(db, get_or_404(db, m.ParameterModel, ident)))


@router.get("/parametermodel/list")
def model_list(db=Depends(get_db)):
    # The model form fills its "parameter definition" drop-down from this call.
    return ok(all_rows(db, m.ParameterDefinition, definition))


@router.post("/parametermodel/save")
def model_save(body: dict, request: Request, db=Depends(get_db)):
    row = get_or_404(db, m.ParameterModel, body["id"]) if body.get("id") else m.ParameterModel()
    with db.no_autoflush:
        set_model(db, row, body)
    db.add(row)
    db.flush()
    audit(db, request, "ParameterModel", "UPDATE" if body.get("id") else "CREATE", row.name)
    db.commit()
    return ok(message="Parameter model saved")


@router.get("/parametermodel/export")
def model_export(exportType: str = "XLSX", db=Depends(get_db)):
    return export_dicts(all_rows(db, m.ParameterModel, lambda x: model_dict(db, x)), "parameter_models", exportType)


@router.get("/parametermodel/exportemptytemplate")
def model_template():
    return sheet_file(["name", "parameterDefinitionName", "technology", "modelHttpType", "moduleUrl"], [],
                      "parameter_model_template")


# ---------- hubs: by name, bulk edit, Excel import/export ----------
@router.get("/hub/getbyname/{name}")
def hub_by_name(name: str, db=Depends(get_db)):
    found = db.scalar(select(m.Hub).filter_by(name=name))
    return ok(hub(found)) if found else fail("Hub not found", 404)


@router.get("/hub/getbyserviceprovider/{name}")
def hubs_by_provider(name: str, db=Depends(get_db)):
    return ok([hub(x) for x in db.scalars(select(m.Hub).join(m.Partner).where(m.Partner.name == name))])


@router.get("/hub/grid")
def hub_grid(partnerId: int, db=Depends(get_db)):
    return ok([hub(x) for x in db.scalars(select(m.Hub).filter_by(partner_id=partnerId).order_by(m.Hub.name))])


@router.post("/hub/bulksave")
def hub_bulk(partnerId: int, body: list[dict], request: Request, db=Depends(get_db)):
    for item in body:
        row = get_or_404(db, m.Hub, item.get("id"))
        if row.partner_id != partnerId:
            fail("Hub does not belong to this partner")
        set_hub(db, row, {**item, "partner": {"id": partnerId}})
    audit(db, request, "Hub", "BULK_UPDATE", f"{len(body)} hubs")
    db.commit()
    return ok(message=f"{len(body)} hubs saved")


HUB_HEADERS = ["Partner", "Hub Name", "Address", "Postal Code", "Active"]


@router.get("/hub/export")
def hub_export(exportType: str = "XLSX", db=Depends(get_db)):
    rows = [[h.partner.name, h.name, h.address, h.postal_code, h.active] for h in db.scalars(select(m.Hub))]
    return sheet_file(HUB_HEADERS, rows, "hubs", exportType)


@router.get("/hub/exportemptytemplate")
def hub_template():
    return sheet_file(HUB_HEADERS, [], "hub_template")


@router.post("/hub/batchupdate")
def hub_batch(request: Request, file: UploadFile = File(...), db=Depends(get_db)):
    count = 0
    for line, r in read_sheet(file.file.read()):
        owner = db.scalar(select(m.Partner).filter_by(name=r.get("Partner")))
        if not owner or not r.get("Hub Name"):
            fail(f"Row {line}: unknown partner or empty hub name")
        row = db.scalar(select(m.Hub).filter_by(name=r["Hub Name"])) or m.Hub(name=r["Hub Name"])
        row.partner, row.address, row.postal_code = owner, r.get("Address"), r.get("Postal Code")
        row.active = as_bool(r.get("Active", True))
        db.add(row)
        db.flush()
        count += 1
    audit(db, request, "Hub", "IMPORT", f"{count} rows")
    db.commit()
    return ok(message=f"{count} hubs imported")


def progress_stream():
    async def events():
        # Imports finish inside the upload request, so this only keeps the connection open for the UI.
        for _ in range(30):
            yield ': waiting\n\n'
            await asyncio.sleep(1)
    return StreamingResponse(events(), media_type="text/event-stream")


@router.get("/hub/progress")
def hub_progress():
    return progress_stream()


# ---------- hub x order type grid ----------
@router.get("/huborderttype/grid")
def hub_order_grid(partnerId: int, db=Depends(get_db)):
    maps = db.scalars(select(m.PartnerOrderMapping).filter_by(partner_id=partnerId, active=True)).all()
    saved = {(x.hub_id, x.mapping_id): x for x in db.scalars(select(m.HubOrderType))}
    result = []
    for h in db.scalars(select(m.Hub).filter_by(partner_id=partnerId).order_by(m.Hub.name)):
        cells = []
        for pom in maps:
            x = saved.get((h.id, pom.id))
            cells.append({"id": x.id if x else None, "orderTypeId": pom.order_type_id,
                          "orderTypeName": pom.order_type.order_type, "partnerOrderMappingId": pom.id,
                          "active": bool(x and x.active), "minCapacity": x.min_capacity if x else 0,
                          "maxCapacity": x.max_capacity if x else 0})
        result.append({"hubId": h.id, "hubName": h.name, "cells": cells})
    return ok(result)


@router.post("/huborderttype/bulksave")
def hub_order_bulk(body: list[dict], request: Request, db=Depends(get_db)):
    for item in body:
        row = db.scalar(select(m.HubOrderType).filter_by(hub_id=ref(item, "hub"),
                                                          mapping_id=ref(item, "partnerOrderMapping")))
        if not row:
            if not (item.get("active") or item.get("minCapacity") or item.get("maxCapacity")):
                continue
            row = m.HubOrderType()
        with db.no_autoflush:
            set_hub_order(db, row, item)
        db.add(row)
        db.flush()
    audit(db, request, "HubOrderType", "BULK_UPDATE", f"{len(body)} cells")
    db.commit()
    return ok(message="Bulk update saved successfully")


# ---------- dashboard and change log ----------
@router.get("/dashboard/stats")
def stats(db=Depends(get_db)):
    def count(model, *where):
        return db.scalar(select(func.count()).select_from(model).where(*where))
    return ok({"totalPartners": count(m.Partner), "activePartners": count(m.Partner, m.Partner.active),
               "totalProfiles": count(m.Profile), "totalCoverageEntries": count(m.Coverage),
               "totalRoles": count(m.Role), "totalHubs": count(m.Hub)})


@router.get("/audit/entitytypes")
def entity_types(db=Depends(get_db)):
    return ok(sorted(set(db.scalars(select(m.AuditLog.entity_type)))))


@router.get("/audit/list/{page_no}/{page_size}")
def audit_list(page_no: int, page_size: int, request: Request, entityType: str = "", fromDate: str = "",
               toDate: str = "", db=Depends(get_db)):
    rows = [{"id": x.id, "entityType": x.entity_type, "action": x.action, "description": x.description,
             "changedBy": x.changed_by, "changedAt": x.changed_at.isoformat() + "Z"}
            for x in db.scalars(select(m.AuditLog).order_by(m.AuditLog.id.desc()))]
    rows = [r for r in rows if (not entityType or r["entityType"] == entityType)
            and (not fromDate or r["changedAt"][:10] >= fromDate) and (not toDate or r["changedAt"][:10] <= toDate)]
    return page(rows, page_no, page_size, request)
