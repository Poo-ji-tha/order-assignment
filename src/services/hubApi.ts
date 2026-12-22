/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  hubApi.ts file - server calls for hubs, bulk edit and import
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";
import { subscribeSse } from "../utils/sse";

/**
 * hubApi.ts — Hub management service.
 *
 * Wraps the /hub endpoints: paginated listing, lookups by id/name/service
 * provider, create-or-update, file export/template download, multipart batch
 * import, and an SSE progress stream. Blob/SSE/multipart calls use the raw
 * `api` client; the rest go through the shared apiHandler.
 *
 * Endpoints:
 *   GET    /hub/showdata/{pageNo}/{pageSize}
 *   GET    /hub/getbyid/{id}
 *   GET    /hub/getbyname/{name}
 *   GET    /hub/getbyserviceprovider/{name}
 *   POST   /hub/save
 *   GET    /hub/export?exportType=XLSX|CSV
 *   GET    /hub/exportemptytemplate
 *   POST   /hub/batchupdate           (multipart/form-data)
 *   GET    /hub/progress              (SSE stream)
 */

/**
 * getHubs
 * -------
 * GET LIST — fetches one page of hubs for the Hub table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of hub rows.
 */
export const getHubs = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/hub/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getHubById
 * ----------
 * GET BY ID — fetches a single hub so the Edit form can be pre-filled.
 *
 * @param id database id of the hub.
 * @returns the backend envelope holding that one hub.
 */
export const getHubById = (id: number) =>
  apiHandler({
    url: `/hub/getbyid/${id}`,
    method: "get",
  });

/**
 * getHubByName
 * ------------
 * GET BY NAME — looks a hub up by its name instead of its id.
 *
 * @param name hub name; it is URL-encoded so spaces and symbols are safe.
 * @returns the backend envelope holding the matching hub.
 */
export const getHubByName = (name: string) =>
  apiHandler({
    url: `/hub/getbyname/${encodeURIComponent(name)}`,
    method: "get",
  });

/**
 * getHubsByServiceProvider
 * ------------------------
 * GET BY SERVICE PROVIDER — fetches all hubs belonging to one 3PL partner.
 * Used to fill the "Hub" dropdown after a partner has been chosen.
 *
 * @param name name of the service provider / partner.
 * @returns the backend envelope holding that partner's hubs.
 */
export const getHubsByServiceProvider = (name: string) =>
  apiHandler({
    url: `/hub/getbyserviceprovider/${encodeURIComponent(name)}`,
    method: "get",
  });

/**
 * createHub
 * ---------
 * CREATE / UPDATE — saves a hub. The backend creates a new record when there
 * is no id in the payload and updates the existing one when there is.
 *
 * @param data the hub values collected by the form.
 * @returns the backend envelope holding the saved hub.
 */
export const createHub = (data: unknown) =>
  apiHandler({
    url: "/hub/save",
    method: "post",
    data,
  });

/**
 * exportHubs
 * ----------
 * EXPORT (returns file blob) — downloads the whole hub list as a file.
 * Uses the raw axios client because the answer is a file, not JSON.
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportHubs = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/hub/export", {
    params: { exportType },
    responseType: "blob", // tell axios to keep the bytes as a file
    withCredentials: true,
  });

/**
 * downloadHubTemplate
 * -------------------
 * DOWNLOAD EMPTY IMPORT TEMPLATE — gets the blank spreadsheet the user fills
 * in before running a bulk import.
 *
 * @returns the axios response whose data is the template file.
 */
export const downloadHubTemplate = () =>
  api.get("/hub/exportemptytemplate", {
    responseType: "blob",
    withCredentials: true,
  });

/**
 * batchUpdateHubs
 * ---------------
 * BATCH IMPORT (multipart) — uploads a completed template so the backend can
 * create or update many hubs in one go.
 *
 * @param file the .xlsx or .csv file the user picked.
 * @returns the axios response describing how the import started.
 */
export const batchUpdateHubs = (file: File) => {
  // A file upload has to be sent as form data, not as JSON.
  const formData = new FormData();
  formData.append("file", file);

  return api.post("/hub/batchupdate", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    withCredentials: true,
  });
};

/**
 * subscribeHubProgress
 * --------------------
 * SSE PROGRESS — streamed via fetch so we can send the Bearer token (the
 * native EventSource can't set headers). Returns a handle with close().
 *
 * @param onMessage called with each progress update the server pushes.
 * @returns a handle; call its close() to stop listening.
 */
export const subscribeHubProgress = (onMessage: (msg: any) => void) =>
  subscribeSse("/hub/progress", onMessage);


/**
 * getHubGrid
 * ----------
 * Fetches every hub of one partner as an editable grid, used by the bulk hub
 * update popup.
 *
 * @param partnerId database id of the chosen partner.
 * @returns the axios response holding the grid rows.
 */
export const getHubGrid = (partnerId: number) =>
  api.get(`/hub/grid`, { params: { partnerId } });

/**
 * bulkSaveHubs
 * ------------
 * Saves all the rows the user changed in the bulk hub update popup in one call.
 *
 * @param partnerId database id of the partner the rows belong to.
 * @param payload   the changed rows.
 * @returns the axios response confirming the save.
 */
export const bulkSaveHubs = (partnerId: number, payload: any[]) =>
  api.post(`/hub/bulksave`, payload, { params: { partnerId } });