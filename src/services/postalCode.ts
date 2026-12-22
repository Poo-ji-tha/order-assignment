/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  postalCode.ts file - server calls for postal codes
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * postalCode.ts — Postal Code master-data service.
 *
 * Wraps the /postalcode endpoints used by the Postal Code screen: a paged and
 * searchable list, fetch one record by id, and create-or-update. Postal codes
 * are the link between a customer address and the hubs that can serve it, so
 * this data feeds the Coverage screens as well.
 */
import { apiHandler } from "./apiHandler";

/**
 * getPostalCodeDetails
 * --------------------
 * Fetches one page of postal codes for the Postal Code table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sort column, sort direction).
 * @returns the backend envelope holding the page of postal-code rows.
 */
export const getPostalCodeDetails = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    // Page numbers sit in the URL; filters go in the query string.
    url: `/postalcode/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getPostalCodeById
 * -----------------
 * Fetches a single postal code so the Edit form can be pre-filled.
 *
 * @param id database id of the postal code.
 * @returns the backend envelope holding that one postal code.
 */
export const getPostalCodeById = (id: number) =>
  apiHandler({
    url: `/postalcode/getbyid/${id}`,
    method: "get",
  });

/**
 * savePostalCode
 * --------------
 * Creates a new postal code, or updates an existing one when the payload
 * carries an id — the backend uses the same endpoint for both.
 *
 * @param data the postal-code values collected by the form.
 * @returns the backend envelope holding the saved postal code.
 */
export const savePostalCode = (data: any) =>
  apiHandler({
    url: "/postalcode/save",
    method: "post",
    data,
  });

  