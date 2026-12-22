# Module overview: Shared API response and data handling helpers.
# Shared API response and data handling helpers.
# Builds standard success envelopes and raises HTTP errors.
# Provides record lookup, required value, and nested reference checks.
# Flattens response data for search and sorting.
# Handles pagination and spreadsheet import or export.
# Writes audit events for supported administrative changes.
# Routers reuse these functions to keep response behavior consistent.

"""Response envelope, paging/sorting, Excel/CSV export and audit helpers."""
import csv
import io
import json

from fastapi import HTTPException, Request
from fastapi.responses import Response
from openpyxl import Workbook, load_workbook

from .models import AuditLog

XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def ok(data=None, message="Success"):
    return {"status": "OK", "message": message, "data": data}


def fail(message, code=400):
    raise HTTPException(code, message)


def get_or_404(db, model, ident):
    obj = db.get(model, int(ident)) if ident not in (None, "") else None
    if obj is None:
        fail(f"{model.__name__} not found", 404)
    return obj


def ref(payload, key):
    """Read the id from a nested object such as {"partner": {"id": 1}}."""
    value = (payload.get(key) or {}).get("id")
    if not value:
        fail(f"{key} is required")
    return value


def required(value, label):
    value = str(value or "").strip()
    if not value:
        fail(f"{label} is required")
    return value


def flatten(value, prefix=""):
    out = {}
    if isinstance(value, dict):
        for k, v in value.items():
            out.update(flatten(v, f"{prefix}.{k}" if prefix else k))
    elif isinstance(value, list):
        out[prefix] = ", ".join(str(v.get("name", v) if isinstance(v, dict) else v) for v in value)
    else:
        out[prefix] = value
    return out


def _sort_value(row, key):
    flat = flatten(row)
    wanted = key.lower().replace(" ", "").replace("_", "")
    for name, value in flat.items():
        if name.lower() == wanted or name.lower().replace(".", "") == wanted:
            return value
    for name, value in flat.items():
        if name.lower().startswith(wanted + ".") and name.endswith(("name", "orderType", "zipCode")):
            return value
    return None


def page(rows, page_no, page_size, request: Request):
    q = request.query_params
    search = (q.get("search") or "").strip().lower()
    if search:
        rows = [r for r in rows if any(search in str(v).lower() for v in flatten(r).values() if v is not None)]
    sort_by = q.get("sortBy")
    if sort_by:
        def key(row):
            v = _sort_value(row, sort_by)
            if isinstance(v, (int, float)):
                return (0, v, "")
            return (1, 0, str(v or "").lower())
        rows = sorted(rows, key=key, reverse=(q.get("sortDir") or "").lower() == "desc")
    page_no, page_size = max(page_no, 1), max(page_size, 1)
    start = (page_no - 1) * page_size
    return ok({"content": rows[start:start + page_size], "totalElements": len(rows),
               "totalPages": -(-len(rows) // page_size), "last": start + page_size >= len(rows)})


def sheet_file(headers, rows, name, kind="XLSX"):
    def cell(v):
        v = json.dumps(v) if isinstance(v, (dict, list)) else v
        # stop spreadsheet apps from running text as a formula
        return "'" + v if isinstance(v, str) and v.startswith(("=", "+", "-", "@")) else v

    if kind.upper() == "CSV":
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(headers)
        w.writerows([[cell(v) for v in r] for r in rows])
        body, media, ext = buf.getvalue().encode("utf-8-sig"), "text/csv", "csv"
    else:
        wb = Workbook()
        wb.active.append(headers)
        for r in rows:
            wb.active.append([cell(v) for v in r])
        buf = io.BytesIO()
        wb.save(buf)
        body, media, ext = buf.getvalue(), XLSX, "xlsx"
    return Response(body, media_type=media,
                    headers={"Content-Disposition": f'attachment; filename="{name}.{ext}"'})


def export_dicts(rows, name, kind):
    flat = [flatten(r) for r in rows]
    headers = list(dict.fromkeys(k for r in flat for k in r))
    return sheet_file(headers, [[r.get(h) for h in headers] for r in flat], name, kind)


def read_sheet(content):
    try:
        ws = load_workbook(io.BytesIO(content), read_only=True, data_only=True).active
    except Exception:
        fail("Please upload a valid .xlsx file")
    rows = ws.iter_rows(values_only=True)
    headers = [str(h or "").strip() for h in next(rows, [])]
    for line, row in enumerate(rows, start=2):
        if any(v not in (None, "") for v in row):
            yield line, {h: ("" if v is None else str(v).strip()) for h, v in zip(headers, row)}


def as_bool(value):
    return str(value).strip().lower() not in ("false", "no", "0", "inactive")


def audit(db, request: Request, entity, action, label):
    db.add(AuditLog(entity_type=entity, action=action, description=f"{action} {entity}: {label}"[:500],
                    changed_by=request.state.user.username))
