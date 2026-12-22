/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  cityApi.ts file - server calls for cities
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * cityApi.ts — City master-data service.
 *
 * Wraps the /city endpoints used by the City screen: a paged and searchable
 * list, fetch one record by id, create-or-update, and a plain list used to
 * fill the "City" dropdown on other screens. Every call goes through the
 * shared apiHandler so success and error messages behave the same everywhere.
 */
import { apiHandler } from "./apiHandler";

/**
 * getCityDetails
 * --------------
 * Fetches one page of cities for the City table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sort column, sort direction).
 * @returns the backend envelope holding the page of city rows.
 */
export const getCityDetails = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    // Page numbers sit in the URL; filters go in the query string.
    url: `/city/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getCityById
 * -----------
 * Fetches a single city so the Edit form can be pre-filled.
 *
 * @param id database id of the city.
 * @returns the backend envelope holding that one city.
 */
export const getCityById = (id: number) =>
  apiHandler({
    url: `/city/getbyid/${id}`,
    method: "get",
  });

/**
 * saveCity
 * --------
 * Creates a new city, or updates an existing one when the payload carries an
 * id — the backend uses the same endpoint for both.
 *
 * @param data the city values collected by the form.
 * @returns the backend envelope holding the saved city.
 */
export const saveCity = (data: any) =>
  apiHandler({
    url: "/city/save",
    method: "post",
    data,
  });

/**
 * getCityList
 * -----------
 * Fetches every city inside one state, for cascading dropdowns
 * (Country -> State -> City).
 *
 * @param stateId database id of the chosen state.
 * @returns the backend envelope holding the list of cities.
 */
 export const getCityList = (stateId: number) =>
  apiHandler({
    url: `/city/list/${stateId}`,
    method: "get",
  });