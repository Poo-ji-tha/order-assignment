/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  countryApi.ts file - server calls for countries
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * countryApi.ts — Country master-data service.
 *
 * Wraps the /country endpoints used by the Country screen: a paged and
 * searchable list, fetch one record by id, create-or-update, and a plain list
 * used to fill the "Country" dropdown at the top of the Country -> State ->
 * City cascade. Every call goes through the shared apiHandler.
 */
import { apiHandler } from "./apiHandler";

/* ================= COUNTRY TYPES ================= */

/** One country record as the form sends it and the table shows it. */
export type Country = {
  id?: number; // absent when creating, present when updating
  name: string; // e.g. "United States"
  code: string; // short ISO code, e.g. "US"
};

/* ================= GET LIST ================= */

/**
 * getCountryDetails
 * -----------------
 * Fetches one page of countries for the Country table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sort column, sort direction).
 * @returns the backend envelope holding the page of country rows.
 */
export const getCountryDetails = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    // Page numbers sit in the URL; filters go in the query string.
    url: `/country/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/* ================= GET BY ID ================= */

/**
 * getCountryById
 * --------------
 * Fetches a single country so the Edit form can be pre-filled.
 *
 * @param id database id of the country.
 * @returns the backend envelope holding that one country.
 */
export const getCountryById = (id: number) =>
  apiHandler({
    url: `/country/getbyid/${id}`,
    method: "get",
  });

/* ================= CREATE / UPDATE ================= */

/**
 * createCountry
 * -------------
 * Creates a new country, or updates an existing one when data.id is set —
 * the backend uses the same endpoint for both.
 *
 * @param data the country values collected by the form.
 * @returns the backend envelope holding the saved country.
 */
export const createCountry = (data: Country) =>
  apiHandler({
    url: "/country/save",
    method: "post",
    data,
  });


/**
 * getCountryList
 * --------------
 * Fetches every country as a simple list, used to fill dropdowns.
 *
 * @returns the backend envelope holding the list of countries.
 */
   export const getCountryList = () =>
  apiHandler({
    url: "/country/list",
    method: "get",
  });