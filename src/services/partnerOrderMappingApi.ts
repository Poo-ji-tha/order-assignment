/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  partnerOrderMappingApi.ts file - server calls for partner / order type mappings
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * partnerOrderMappingApi.ts — Partner ↔ Order Type mapping service.
 *
 * Defines which 3PL partner is allowed to handle which SFDC order type. Wraps
 * the /map endpoints for paginated listing, dropdown list, lookup by id, and
 * create-or-update; export uses the raw `api` client for the file blob.
 *
 * Endpoints:
 *   GET   /map/showdata/{pageNo}/{pageSize}
 *   GET   /map/list                            (dropdown)
 *   GET   /map/getbyid/{id}
 *   GET   /map/getordersbypartner/{partnerId}
 *   GET   /map/getmapping/{partnerId}/{orderTypeId}
 *   POST  /map/save
 *   GET   /map/export?exportType=XLSX|CSV
 */

/**
 * getMappings
 * -----------
 * Fetches one page of partner / order-type mappings for the table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of mapping rows.
 */
export const getMappings = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/map/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * listMappings
 * ------------
 * Fetches every mapping as a simple list, used to fill dropdowns on the
 * Service Category screens.
 *
 * @returns the backend envelope holding the list of mappings.
 */
export const listMappings = () =>
  apiHandler({ url: "/map/list", method: "get" });

/**
 * getMappingById
 * --------------
 * Fetches a single mapping so the Edit form can be pre-filled.
 *
 * @param id database id of the mapping.
 * @returns the backend envelope holding that one mapping.
 */
export const getMappingById = (id: number) =>
  apiHandler({ url: `/map/getbyid/${id}`, method: "get" });

/**
 * createMapping
 * -------------
 * Links a partner to an order type, or updates an existing link when the
 * payload carries an id.
 *
 * @param data the mapping values collected by the form.
 * @returns the backend envelope holding the saved mapping.
 */
export const createMapping = (data: unknown) =>
  apiHandler({ url: "/map/save", method: "post", data });

/**
 * exportMappings
 * --------------
 * Downloads the whole mapping list as a file. Uses the raw axios client
 * because the answer is a file rather than JSON.
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportMappings = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/map/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });
