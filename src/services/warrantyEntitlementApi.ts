/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  warrantyEntitlementApi.ts file - server calls for warranty entitlements
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * warrantyEntitlementApi.ts — Warranty Entitlement service (/restwarranty).
 *
 * Maps 3PL partners to the warranty entitlement types they handle.
 *
 * Endpoints:
 *   GET  /restwarranty/warrantyentitlementdata/{pageNo}/{pageSize}?search=
 *   GET  /restwarranty/list                       (partner + warranty dropdowns)
 *   GET  /restwarranty/getbyid/{id}
 *   POST /restwarranty/save                        (edit a single entitlement)
 *   POST /restwarranty/addnew                      (add many for one partner)
 *   GET  /restwarranty/export?exportType=XLSX|CSV
 */

/**
 * getWarrantyEntitlements
 * -----------------------
 * GET LIST (paginated) — fetches one page of partner → warranty mappings.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sorting).
 * @returns the backend envelope holding the page of entitlement rows.
 */
export const getWarrantyEntitlements = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/restwarranty/warrantyentitlementdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * listWarrantyDropdowns
 * ---------------------
 * DROPDOWNS — { WarrantyEntitlementList: string[], PartnerList: {id,name}[] }.
 * One call gives the Add form both lists it needs.
 *
 * @returns the backend envelope holding both dropdown lists.
 */
export const listWarrantyDropdowns = () =>
  apiHandler({ url: "/restwarranty/list", method: "get" });

/**
 * getWarrantyEntitlementById
 * --------------------------
 * GET BY ID — { entitlement, serviceProviderList, warrantyEntitlementList }.
 * Returns the record plus the dropdown lists, so the Edit form opens in one call.
 *
 * @param id database id of the entitlement.
 * @returns the backend envelope holding the record and its option lists.
 */
export const getWarrantyEntitlementById = (id: number) =>
  apiHandler({ url: `/restwarranty/getbyid/${id}`, method: "get" });

/**
 * saveWarrantyEntitlement
 * -----------------------
 * EDIT a single entitlement
 *   { id, partner: { id }, warrantyEntitlementType, active }
 *
 * @param data the edited entitlement values.
 * @returns the backend envelope holding the saved record.
 */
export const saveWarrantyEntitlement = (data: unknown) =>
  apiHandler({ url: "/restwarranty/save", method: "post", data });

/**
 * addWarrantyEntitlement
 * ----------------------
 * ADD NEW — one partner, several warranty types at once
 *   { partner: { id }, warrantyList: string[], active }
 *
 * @param data the partner plus every warranty type the user ticked.
 * @returns the backend envelope confirming the new rows.
 */
export const addWarrantyEntitlement = (data: unknown) =>
  apiHandler({ url: "/restwarranty/addnew", method: "post", data });

/**
 * exportWarrantyEntitlements
 * --------------------------
 * EXPORT (returns file blob) — downloads the whole list as a file.
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportWarrantyEntitlements = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/restwarranty/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });
