/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceTypeApi.ts file - server calls for service types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * serviceTypeApi.ts — Service Type service.
 *
 * Wraps the /servicetype endpoints: paginated listing, dropdown list,
 * create-or-update, and fetch by id. Export uses the raw `api` client for the
 * file blob; the rest go through the shared apiHandler.
 *
 * Endpoints:
 *   GET    /servicetype/showdata/{pageNo}/{pageSize}
 *   GET    /servicetype/list
 *   GET    /servicetype/getbyid/{id}
 *   POST   /servicetype/save
 *   GET    /servicetype/export?exportType=XLSX|CSV
 */

/**
 * getServiceTypes
 * ---------------
 * GET LIST (paginated) — fetches one page of service types for the table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of service-type rows.
 */
export const getServiceTypes = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/servicetype/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * listOfServiceTypes
 * ------------------
 * DROPDOWN LIST — every service type as a simple list, used to fill the
 * "Service Type" dropdown on the Manual Trigger screen and elsewhere.
 *
 * @returns the backend envelope holding the list of service types.
 */
export const listOfServiceTypes = () =>
  apiHandler({
    url: "/servicetype/list",
    method: "get",
  });

/**
 * createServiceType
 * -----------------
 * CREATE / UPDATE — saves a service type. The backend updates instead of
 * creating when the payload carries an id.
 *
 * @param data the service-type values collected by the form.
 * @returns the backend envelope holding the saved service type.
 */
export const createServiceType = (data: unknown) =>
  apiHandler({
    url: "/servicetype/save",
    method: "post",
    data,
  });

/**
 * getServiceTypeById
 * ------------------
 * GET BY ID — fetches a single service type so the Edit form can be pre-filled.
 *
 * @param id database id of the service type.
 * @returns the backend envelope holding that one service type.
 */
export const getServiceTypeById = (id: number) =>
  apiHandler({
    url: `/servicetype/getbyid/${id}`,
    method: "get",
  });

/**
 * exportServiceTypes
 * ------------------
 * EXPORT (XLSX | CSV)
 *   GET /servicetype/export?exportType=XLSX|CSV
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportServiceTypes = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/servicetype/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });

/**
 * listOfProductTypes
 * ------------------
 * DROPDOWN LIST — every product type as a simple list, used to fill the
 * "Product Type" dropdown on the Manual Trigger screen and elsewhere.
 *
 * @returns the backend envelope holding the list of product types.
 */
export const listOfProductTypes = () =>
  apiHandler({
    url: "/assignment/list",
    method: "get",
  }); 