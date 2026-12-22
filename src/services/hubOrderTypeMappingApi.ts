/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  hubOrderTypeMappingApi.ts file - server calls for hub / order type mappings
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * hubOrderTypeMappingApi.ts — Hub × Order Type mapping service.
 *
 * Endpoints:
 *   GET    /huborderttype/showdata/{pageNo}/{pageSize}
 *   GET    /huborderttype/getbyid/{id}
 *   POST   /huborderttype/save
 *   GET    /huborderttype/grid?partnerId=
 *   POST   /huborderttype/bulksave
 */

/**
 * getHubOrderTypes
 * ----------------
 * GET LIST — fetches one page of hub / order-type mappings for the table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of mapping rows.
 */
export const getHubOrderTypes = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/huborderttype/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getHubOrderTypeById
 * -------------------
 * GET BY ID — fetches a single mapping so a form can be pre-filled.
 *
 * @param id database id of the mapping.
 * @returns the backend envelope holding that one mapping.
 */
export const getHubOrderTypeById = (id: number) =>
  apiHandler({
    url: `/huborderttype/getbyid/${id}`,
    method: "get",
  });

/**
 * createHubOrderType
 * ------------------
 * CREATE / UPDATE — saves one hub / order-type mapping. The backend creates a
 * new record when no id is supplied and updates the existing one when it is.
 *
 * @param data the mapping values to save.
 * @returns the backend envelope holding the saved mapping.
 */
export const createHubOrderType = (data: unknown) =>
  apiHandler({
    url: "/huborderttype/save",
    method: "post",
    data,
  });

/**
 * getHubOrderTypeGrid
 * -------------------
 * Partner-level grid — full matrix of hubs x order types for that partner.
 * Feeds the bulk update popup, where each cell can be ticked and given a
 * priority.
 *
 * @param partnerId database id of the chosen partner.
 * @returns the backend envelope holding the grid rows.
 */
export const getHubOrderTypeGrid = (partnerId: number) =>
  apiHandler({
    url: `/huborderttype/grid`,
    method: "get",
    params: { partnerId },
  });

/**
 * bulkSaveHubOrderType
 * --------------------
 * BULK SAVE — writes every row the user changed in the grid in a single call.
 *
 * @param payload the changed mapping rows.
 * @returns the backend envelope confirming the save.
 */
export const bulkSaveHubOrderType = (payload: unknown[]) =>
  apiHandler({
    url: `/huborderttype/bulksave`,
    method: "post",
    data: payload,
  });