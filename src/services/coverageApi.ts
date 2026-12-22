/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  coverageApi.ts file - server calls for hub coverage, import and export
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";
import { subscribeSse } from "../utils/sse";

/**
 * coverageApi.ts — Hub Coverage service (/restcoverage).
 *
 * Wraps the /restcoverage endpoints: paginated listing, lookups by id and
 * postal code, save, priority bulk-update, file export/template download,
 * multipart batch import, an SSE progress stream, and map coverage-point and
 * partner-hub lookups. Blob/SSE/multipart and map calls use the raw `api`
 * client; the rest go through the shared apiHandler.
 */

/**
 * getCoverage
 * -----------
 * Fetches one page of coverage rows for the Coverage table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of coverage rows.
 */
export const getCoverage = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/restcoverage/getcoverage/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getCoverageById
 * ---------------
 * Fetches a single coverage row so the Edit form can be pre-filled.
 *
 * @param id database id of the coverage row.
 * @returns the backend envelope holding that one row.
 */
export const getCoverageById = (id: number) =>
  apiHandler({
    url: `/restcoverage/getcoveragebyid/${id}`,
    method: "get",
  });

/**
 * getCoverageByPostalCode
 * -----------------------
 * Fetches every hub that covers one postal code. This is what the priority
 * popup shows, grouped by order type.
 *
 * @param postalCode the postal code to look up; URL-encoded for safety.
 * @returns the backend envelope holding the matching coverage rows.
 */
export const getCoverageByPostalCode = (postalCode: string) =>
  apiHandler({
    url: `/restcoverage/getcoveragebypostalcode/${encodeURIComponent(postalCode)}`,
    method: "get",
  });

/**
 * saveCoverage
 * ------------
 * Saves new or edited coverage. The endpoint accepts several rows at once,
 * because one postal code can be linked to many hubs and order types.
 *
 * @param data the coverage rows built by the Add/Edit form.
 * @returns the backend envelope confirming the save.
 */
export const saveCoverage = (data: unknown) =>
  apiHandler({ url: "/restcoverage/savecoveragebulk", method: "post", data });

/** One row of the "edit priorities for a postal code" popup. */
export type CoveragePriorityUpdate = {
  hubCoverageId: number; // which coverage row is being changed
  serviceProviderHubId: number; // the hub behind that row
  postalCodeId: number | null; // the area it covers
  basicPriority: number; // rank for simple jobs (lower wins)
  complexPriority: number; // rank for complex jobs (lower wins)
  active: boolean; // whether this coverage is switched on
};

/**
 * updateCoveragePriority
 * ----------------------
 * Bulk-update basic/complex priorities for all hubs covering a postal code.
 * POST /restcoverage/updatepriority  (array body).
 *
 * @param data every row shown in the priority popup, with its new values.
 * @returns the backend envelope confirming the update.
 */
export const updateCoveragePriority = (data: CoveragePriorityUpdate[]) =>
  apiHandler({ url: "/restcoverage/updatepriority", method: "post", data });

/**
 * exportCoverage
 * --------------
 * Downloads the whole coverage list as a spreadsheet. Uses the raw axios
 * client because the answer is a file rather than JSON.
 *
 * @param exportType file format to produce (Excel).
 * @returns the axios response whose data is the file content.
 */
export const exportCoverage = (exportType: "XLSX" ) =>
  api.get("/restcoverage/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });

/**
 * downloadCoverageTemplate
 * ------------------------
 * Gets the blank spreadsheet the user fills in before a bulk import.
 *
 * @returns the axios response whose data is the template file.
 */
export const downloadCoverageTemplate = () =>
  api.get("/restcoverage/exportemptytemplate", {
    responseType: "blob",
    withCredentials: true,
  });

/**
 * batchUpdateCoverage
 * -------------------
 * Uploads a completed template so the backend can create or update many
 * coverage rows at once.
 *
 * @param fileOrFormData   the .xlsx or .csv file OR pre-built FormData with file, serviceProvider, orderTypeId.
 * @param serviceProvider  optional partner name (used only if fileOrFormData is a File).
 * @returns the axios response describing how the import started.
 */
export const batchUpdateCoverage = (fileOrFormData: File | FormData, serviceProvider?: string) => {
  let fd: FormData;

  if (fileOrFormData instanceof FormData) {
    fd = fileOrFormData;
  } else {
    fd = new FormData();
    fd.append("file", fileOrFormData);
    if (serviceProvider) fd.append("serviceProvider", serviceProvider);
  }

  return api.post("/restcoverage/batchupdate", fd, {
    headers: { "Content-Type": "multipart/form-data" },
    withCredentials: true,
    responseType: "blob", // Always expect blob response, even for errors (422)
  });
};

/**
 * subscribeCoverageProgress
 * -------------------------
 * SSE PROGRESS — streamed via fetch so we can send the Bearer token (the
 * native EventSource can't set headers). Returns a handle with close().
 *
 * @param onMessage called with each progress update the server pushes.
 * @returns a handle; call its close() to stop listening.
 */
export const subscribeCoverageProgress = (onMessage: (msg: any) => void) =>
  subscribeSse("/restcoverage/progress", onMessage);

/**
 * getCoveragePoints
 * -----------------
 * Coverage points for the map. hubId is optional — pass only partnerId to get
 * every point for that partner; add hubId to narrow to a single hub.
 *
 * @param partnerId database id of the partner to map.
 * @param hubId     optional hub id to show one hub's area only.
 * @returns the axios response holding the map points.
 */
export const getCoveragePoints = (partnerId: number, hubId?: number) => {
  // Build the query string by hand so hubId can be left out entirely.
  const params = new URLSearchParams({ partnerId: String(partnerId) });
  if (hubId != null) params.set("hubId", String(hubId));

  return api.get(`/restcoverage/coveragepoints?${params.toString()}`);
};

/**
 * getPartnerHubs
 * --------------
 * Hub options for a partner — used by the Coverage map's Hub dropdown,
 * populated after a partner is selected.
 *   GET /hubsbypartner/{partnerId}
 *
 * @param partnerId database id of the chosen partner.
 * @returns the axios response holding that partner's hubs.
 */
export const getPartnerHubs = (partnerId: number) => {
  return api.get(`restcoverage/hubsbypartner/${partnerId}`);
};


/**
 * getOrderTypesByHub
 * ------------------
 * Order types available for a given hub (drives the Order Type multi-select).
 *
 * @param hubId database id of the chosen hub.
 * @returns the backend envelope holding the order types that hub handles.
 */
export const getOrderTypesByHub = (hubId: number) =>
  apiHandler({
    url: `/restcoverage/ordertypesbyhub/${hubId}`,
    method: "get",
  });

/**
 * getOrderTypesByPartner
 * ----------------------
 * Order types available for a given 3PL partner (used by batch import).
 * GET /map/getordersbypartner/{partnerId}
 *
 * @param partnerId database id of the chosen partner.
 * @returns the backend envelope holding the order types for that partner.
 */
export const getOrderTypesByPartner = (partnerId: number) =>
  api.get(`/map/getordersbypartner/${partnerId}`);

/**
 * getServiceCategories
 * --------------------
 * Service categories for a partner + one or more selected order types.
 * Drives the dynamic per-category Min/Max text fields.
 *
 * @param partnerId    database id of the chosen partner.
 * @param orderTypeIds ids of the order types the user ticked.
 * @returns the backend envelope holding the matching service categories.
 */
export const getServiceCategories = (partnerId: number, orderTypeIds: number[]) =>
  apiHandler({
    url: `/restcoverage/servicecategories`,
    method: "get",
    // The API expects the ids as one comma-separated value.
    params: { partnerId, orderTypeIds: orderTypeIds.join(",") },
  });

/**
 * getCoverageFiltered
 * -------------------
 * Filtered coverage lookup — used by the Bulk Update modal. Any combination
 * of these params can be passed; omit ones that aren't set.
 * GET /restcoverage/getcoverage?partnerId=&orderTypeId=&countryId=&stateId=&cityId=&postalCode=
 *
 * @param params whichever filters the user filled in.
 * @returns the backend envelope holding the matching coverage rows.
 */
export const getCoverageFiltered = (params: Record<string, any>) =>
  apiHandler({
    url: `/restcoverage/getcoverage`,
    method: "get",
    params,
  });

/** One changed row sent back from the coverage bulk-update popup. */
export type CoverageBulkUpdateItem = {
  hubCoverageId: number; // which coverage row is being changed
  priority: number; // its new rank (lower wins)
  active: boolean; // whether it stays switched on
};

/**
 * bulkUpdateCoverage
 * ------------------
 * POST /coverage/bulkupdate — array of { hubCoverageId, priority, active }.
 * Saves every row the user edited in the bulk update popup in one call.
 *
 * @param data the changed coverage rows.
 * @returns the backend envelope confirming the update.
 */
export const bulkUpdateCoverage = (data: CoverageBulkUpdateItem[]) =>
  apiHandler({ url: "/restcoverage/bulkupdate", method: "post", data });