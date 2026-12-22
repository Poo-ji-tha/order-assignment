# Module overview: Endpoints for algorithm profiles and version history.
# Endpoints for algorithm profiles and version history.
# Serializers shape profile, parameter, and condition data for the UI.
# Profile saves maintain associated parameter configuration.
# Geographic conditions control where profiles may apply.
# Snapshot creation records each profile configuration version.
# History endpoints list, compare, inspect, and restore versions.
# Audit events record profile changes and restoration actions.

"""Algorithm profiles, their parameters and use conditions, and version history."""
from fastapi import APIRouter, Depends, Request
from sqlalchemy import select

from .. import models as m
from ..common import audit, fail, get_or_404, ok, page, ref, required
from ..db import get_db
from .catalog import definition, order_type

router = APIRouter()


def profile_dict(p):
    return {"id": p.id, "name": p.name, "description": p.description, "active": p.active,
            "default": p.is_default, "isDefault": p.is_default, "runningVersion": p.running_version,
            "orderType": order_type(p.order_type)}


def parameter_dict(x):
    model = {"id": x.model.id, "parameterModelId": x.model.id, "name": x.model.name} if x.model else None
    return {"id": x.id, "parameterDefinition": definition(x.definition), "parameterModel": model,
            "parameterModelId": x.model_id, "weight": x.weight, "priority": x.priority}


def condition_dict(c):
    return {"id": c.id,
            "countryId": {"id": c.country.id, "name": c.country.name} if c.country else None,
            "stateId": {"id": c.state.id, "name": c.state.name} if c.state else None,
            "cityId": {"id": c.city.id, "name": c.city.name} if c.city else None,
            "postalCodeId": {"id": c.postal.id, "zipCode": c.postal.zip_code} if c.postal else None}


def full(p):
    return {"profile": profile_dict(p), "parameters": [parameter_dict(x) for x in p.parameters],
            "useConditions": [condition_dict(c) for c in p.conditions]}


def snapshot(db, p, request, reason):
    """Store the current state of a profile as a new version."""
    db.flush()
    db.refresh(p)
    p.running_version += 1
    db.add(m.ProfileVersion(
        profile_id=p.id, version=p.running_version, change_reason=reason, created_by=request.state.user.username,
        snapshot={"name": p.name, "description": p.description, "active": p.active,
                  "parameters": [{"parameterId": x.definition_id, "parameterName": x.definition.name,
                                  "modelId": x.model_id, "weight": x.weight, "priority": x.priority}
                                 for x in p.parameters]}))
    audit(db, request, "AlgorithmProfile", "UPDATE", f"{p.name}: {reason}")


@router.get("/algorithmprofile/showdata")
def profiles(db=Depends(get_db)):
    return ok([full(p) for p in db.scalars(select(m.Profile).order_by(m.Profile.id))])


@router.get("/algorithmprofile/list")
@router.get("/algorithmversion/profiles")
def profile_list(db=Depends(get_db)):
    return ok([profile_dict(p) for p in db.scalars(select(m.Profile).order_by(m.Profile.name))])


@router.get("/algorithmprofile/parametersdropdown")
def dropdown(db=Depends(get_db)):
    result = []
    for d in db.scalars(select(m.ParameterDefinition)):
        models = db.scalars(select(m.ParameterModel).filter_by(definition_id=d.id))
        result.append({**definition(d), "parameterDefinitionId": d.id,
                       "modules": [{"parameterModelId": x.id, "moduleName": x.name, "technology": x.technology}
                                   for x in models]})
    return ok(result)


@router.get("/algorithmprofile/{ident}")
def profile_one(ident: int, db=Depends(get_db)):
    return ok(profile_dict(get_or_404(db, m.Profile, ident)))


@router.post("/algorithmprofile/save")
def profile_save(body: dict, request: Request, db=Depends(get_db)):
    p = get_or_404(db, m.Profile, body["id"]) if body.get("id") else m.Profile(running_version=0)
    with db.no_autoflush:
        p.name = required(body.get("name"), "Name")
        p.description, p.active = body.get("description"), body.get("active", True)
        p.order_type = get_or_404(db, m.OrderType, ref(body, "orderType"))
    db.add(p)
    db.flush()
    others = select(m.Profile).where(m.Profile.order_type_id == p.order_type_id, m.Profile.is_default,
                                     m.Profile.id != p.id)
    if p.is_default is None or not db.scalar(others):
        p.is_default = db.scalar(others) is None
    snapshot(db, p, request, "Profile saved")
    db.commit()
    return ok(profile_dict(p), "Profile saved successfully")


@router.get("/algorithmprofile/{ident}/parameters")
def parameters(ident: int, db=Depends(get_db)):
    return ok([parameter_dict(x) for x in get_or_404(db, m.Profile, ident).parameters])


@router.post("/algorithmprofile/saveparameters")
def parameters_save(body: dict, request: Request, db=Depends(get_db)):
    p = get_or_404(db, m.Profile, body.get("algorithmProfileId"))
    items = body.get("parameters") or []
    new = []
    for order, item in enumerate(items, start=1):
        d = get_or_404(db, m.ParameterDefinition, item.get("parameterDefinitionId"))
        weight = float(item.get("weight") or 0)
        if not 0 <= weight <= 100:
            fail("Weights must be between 0 and 100")
        new.append(m.ProfileParameter(definition_id=d.id, model_id=item.get("parameterModelId"),
                                      weight=weight, priority=order))
    p.parameters = new
    snapshot(db, p, request, body.get("changeReason") or "Parameters updated")
    db.commit()
    return ok(message="Parameters saved successfully")


@router.get("/algorithmprofile/{ident}/useconditions")
def conditions(ident: int, db=Depends(get_db)):
    return ok([condition_dict(c) for c in get_or_404(db, m.Profile, ident).conditions])


@router.post("/algorithmprofile/{ident}/useconditions")
def conditions_save(ident: int, body: list[dict], request: Request, db=Depends(get_db)):
    p = get_or_404(db, m.Profile, ident)
    for item in body:
        p.conditions.append(m.UseCondition(country_id=item.get("countryId"), state_id=item.get("stateId"),
                                           city_id=item.get("cityId"), postal_code_id=item.get("postalCodeId")))
    audit(db, request, "AlgorithmProfile", "UPDATE", f"{p.name}: conditions added")
    db.commit()
    return ok(message="Conditions saved")


@router.delete("/algorithmprofile/useconditions/{ident}")
def condition_delete(ident: int, request: Request, db=Depends(get_db)):
    db.delete(get_or_404(db, m.UseCondition, ident))
    audit(db, request, "AlgorithmProfile", "DELETE", f"condition #{ident}")
    db.commit()
    return ok(message="Condition deleted")


def version_row(v, running):
    return {"version": v.version, "createdBy": v.created_by, "createdAt": v.created_at.isoformat() + "Z",
            "changeReason": v.change_reason, "current": v.version == running}


def group(db, p):
    q = select(m.ProfileVersion).filter_by(profile_id=p.id).order_by(m.ProfileVersion.version.desc())
    return {"profileId": p.id, "profileName": p.name,
            "versions": [version_row(v, p.running_version) for v in db.scalars(q)]}


def version_of(db, profile_id, number):
    v = db.scalar(select(m.ProfileVersion).filter_by(profile_id=profile_id, version=number))
    return v or fail("Version not found", 404)


@router.get("/algorithmversion/showdata/{page_no}/{page_size}")
def history(page_no: int, page_size: int, request: Request, db=Depends(get_db)):
    return page([group(db, p) for p in db.scalars(select(m.Profile))], page_no, page_size, request)


@router.get("/algorithmversion/{ident}")
def versions(ident: int, db=Depends(get_db)):
    return ok(group(db, get_or_404(db, m.Profile, ident)))


@router.get("/algorithmversion/compare/{ident}/{v1}/{v2}")
def compare(ident: int, v1: int, v2: int, db=Depends(get_db)):
    return ok({"v1": v1, "v2": v2, "previous": version_of(db, ident, v1).snapshot["parameters"],
               "current": version_of(db, ident, v2).snapshot["parameters"]})


@router.get("/algorithmversion/{ident}/{number}")
def version_one(ident: int, number: int, db=Depends(get_db)):
    p = get_or_404(db, m.Profile, ident)
    v = version_of(db, ident, number)
    return ok({**version_row(v, p.running_version), "algorithmeProfiles": profile_dict(p),
               "parameters": v.snapshot["parameters"]})


@router.post("/algorithmversion/{ident}/restore/{number}")
def restore(ident: int, number: int, request: Request, db=Depends(get_db)):
    p = get_or_404(db, m.Profile, ident)
    saved = version_of(db, ident, number).snapshot
    p.parameters = [m.ProfileParameter(definition_id=x["parameterId"], model_id=x["modelId"],
                                       weight=x["weight"], priority=x["priority"]) for x in saved["parameters"]]
    snapshot(db, p, request, f"Restored version {number}")
    db.commit()
    return ok(message=f"Version {number} restored")
