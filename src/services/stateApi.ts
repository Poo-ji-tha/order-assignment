/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  stateApi.ts file - server calls for states
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * stateApi.ts — State master-data service.
 *
 * Wraps the /state endpoints used by the State screen: a paged and searchable
 * list, fetch one record by id, create-or-update, and a plain list used to fill
 * the "State" dropdown on other screens. Every call goes through the shared
 * apiHandler so success and error messages behave the same everywhere.
 */
import { apiHandler } from "./apiHandler";

/**
 * getStateDetails
 * ---------------
 * Fetches one page of states for the State table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sort column, sort direction).
 * @returns the backend envelope holding the page of state rows.
 */
export const getStateDetails = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    // Page numbers sit in the URL; filters go in the query string.
    url: `/state/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getStateById
 * ------------
 * Fetches a single state so the Edit form can be pre-filled.
 *
 * @param id database id of the state.
 * @returns the backend envelope holding that one state.
 */
export const getStateById = (id: number) =>
  apiHandler({
    url: `/state/getbyid/${id}`,
    method: "get",
  });

/**
 * saveState
 * ---------
 * Creates a new state, or updates an existing one when the payload carries an
 * id — the backend uses the same endpoint for both.
 *
 * @param data the state values collected by the form.
 * @returns the backend envelope holding the saved state.
 */
export const saveState = (data: any) =>
  apiHandler({
    url: "/state/save",
    method: "post",
    data,
  });


/**
 * getStateList
 * ------------
 * Fetches every state inside one country, for cascading dropdowns
 * (Country -> State -> City).
 *
 * @param countryId database id of the chosen country.
 * @returns the backend envelope holding the list of states.
 */
 export const getStateList = (countryId: number) =>
  apiHandler({
    url: `/state/list/${countryId}`,
    method: "get",
  });