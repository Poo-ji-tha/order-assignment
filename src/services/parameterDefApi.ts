/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  parameterDefApi.ts file - server calls for parameter definitions
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * parameterDefApi.ts — Parameter Definitions service.
 *
 * Wraps the /parameterdefinitions endpoints: paginated listing (with a
 * cleanParams helper that strips empty filters and lifts pageNo/pageSize into
 * the URL), create, and fetch by id. All calls go through the shared apiHandler.
 *
 *   GET  /parameterdefinitions/showdata/{pageNo}/{pageSize}
 *   POST /parameterdefinitions/save
 *   GET  /parameterdefinitions/getbyid/{id}
 */

import { apiHandler } from "./apiHandler";

/**
 * cleanParams
 * -----------
 * Drops filters the user left empty, so the URL only carries values that
 * actually narrow the results.
 *
 * @param params the raw filter object from the screen.
 * @returns a copy without undefined, null or empty-string values.
 */
const cleanParams = (params?: Record<string, any>) => {
  if (!params) return undefined;

  const out: Record<string, any> = {};

  for (const [k, v] of Object.entries(params)) {
    // Skip anything the user did not fill in.
    if (v === undefined || v === null || v === "") continue;
    out[k] = v;
  }

  return out;
};

/**
 * getParameterDefinitions
 * -----------------------
 * GET LIST — fetches one page of parameter definitions.
 *
 * @param params page number, page size and any filters, all in one object.
 * @returns the backend envelope holding the page of parameter rows.
 */
export const getParameterDefinitions = (params?: Record<string, any>) => {
  const cleaned = cleanParams(params);

  // Fall back to the first page of 10 rows when the caller says nothing.
  const pageNo = cleaned?.pageNo || 1;
  const pageSize = cleaned?.pageSize || 10;

  // remove pageNo/pageSize from query params
  // (this endpoint expects them in the URL path instead)
  delete cleaned?.pageNo;
  delete cleaned?.pageSize;

  return apiHandler({
    url: `/parameterdefinitions/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params: cleaned,
  });
};

/**
 * createParameterDefinition
 * -------------------------
 * CREATE — saves a parameter definition. The backend updates instead of
 * creating when the payload carries an id.
 *
 * @param data the parameter values collected by the form.
 * @returns the backend envelope holding the saved parameter.
 */
export const createParameterDefinition = (data: unknown) =>
  apiHandler({
    url: "/parameterdefinitions/save",
    method: "post",
    data,
    successMessage: "Parameter Definition Created",
  });

/**
 * getParameterDefinitionById
 * --------------------------
 * GET BY ID — fetches a single parameter so the Edit form can be pre-filled.
 *
 * @param id database id of the parameter definition.
 * @returns the backend envelope holding that one parameter.
 */
export const getParameterDefinitionById = (id: number) =>
  apiHandler({
    url: `/parameterdefinitions/getbyid/${id}`,
    method: "get",
  });
