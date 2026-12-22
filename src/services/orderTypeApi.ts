/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  orderTypeApi.ts file - server calls for order types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * orderTypeApi.ts — Order Type service.
 *
 * Wraps the /ordertype endpoints: paginated/searchable/sortable listing, a
 * dropdown list (the paginated endpoint with a large page size), create-or-
 * update, and fetch by id. All calls go through the shared apiHandler.
 *
 *   GET  /ordertype/getordertype/{pageNo}/{pageSize}?search=&status=&sortBy=&sortDir=
 *   POST /ordertype/save
 *   GET  /ordertype/getorderbyid/{id}
 */

import { apiHandler } from "./apiHandler";

/**
 * getOrderTypes
 * -------------
 * GET LIST — fetches one page of order types for the Order Types table.
 *   /ordertype/getordertype/:pageNo/:pageSize?search=&status=&sortBy=&sortDir=
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param rest     any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of order-type rows.
 */
export const getOrderTypes = ({
  pageNo = 1,
  pageSize = 10,
  ...rest
}: Record<string, any> = {}) =>
  apiHandler({
    url: `/ordertype/getordertype/${pageNo}/${pageSize}`,
    method: "get",
    params: rest,
  });

/**
 * listOfOrderTypes
 * ----------------
 * DROPDOWN LIST (all order types — uses the paginated endpoint with a large
 * page size, because the backend has no separate "list everything" endpoint).
 *
 * @returns the backend envelope holding all order types in one page.
 */
export const listOfOrderTypes = () =>
  apiHandler({
    url: `/ordertype/getordertype/1/1000`, // 1000 is well above the real count
    method: "get",
  });
listOfOrderTypes
/**
 * createOrderType
 * ---------------
 * CREATE / UPDATE (same endpoint, includes id when editing).
 *
 * @param data the order-type values collected by the form.
 * @returns the backend envelope holding the saved order type.
 */
export const createOrderType = (data: unknown) =>
  apiHandler({
    url: "/ordertype/save",
    method: "post",
    data,

  });

/**
 * getOrderTypeById
 * ----------------
 * GET BY ID — fetches a single order type so the Edit form can be pre-filled.
 *
 * @param id database id of the order type.
 * @returns the backend envelope holding that one order type.
 */
export const getOrderTypeById = (id: number) =>
  apiHandler({
    url: `/ordertype/getorderbyid/${id}`,
    method: "get",
  });
