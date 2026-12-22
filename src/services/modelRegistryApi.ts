/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  modelRegistryApi.ts file - server calls for the outside scoring module registry
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * modelRegistryApi.ts — Parameter Models (Model Registry) service.
 *
 * Wraps the /parametermodel endpoints for the model registry: paginated
 * listing, create-or-update, fetch by id, the parameter-definition dropdown,
 * and file export/template download. Blob downloads use the raw `api` client;
 * the rest go through the shared apiHandler.
 *
 *   GET   /parametermodel/showdata/{pageNo}/{pageSize}?search=&sortBy=&sortDir=
 *   GET   /parametermodel/list           — Parameter Definitions for the dropdown
 *   GET   /parametermodel/getbyid/{id}
 *   POST  /parametermodel/save
 *   GET   /parametermodel/export?exportType=XLSX|CSV
 *   GET   /parametermodel/exportemptytemplate
 *
 * Save payload (per spec):
 *   { id?, parameterDefinitionId, moduleName, technology, modelHttpType,
 *     moduleUrl, requestBodyTemplate?, responseBodyTemplate?, responseExtractPath? }
 *
 * Save response also returns parameterDefinitionName (read-only).
 */

/**
 * getModelRegistry
 * ----------------
 * Fetches one page of registered scoring modules for the Module Registry table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sorting).
 * @returns the backend envelope holding the page of module rows.
 */
export const getModelRegistry = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any> = {}) =>
  apiHandler({
    url: `/parametermodel/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * createModelRegistry
 * -------------------
 * Registers a new scoring module, or updates an existing one when the payload
 * carries an id — the backend uses the same endpoint for both.
 *
 * @param data the module values collected by the form (name, technology,
 *             HTTP method, URL and the request/response templates).
 * @returns the backend envelope holding the saved module.
 */
export const createModelRegistry = (data: unknown) =>
  apiHandler({
    url: "/parametermodel/save",
    method: "post",
    data,

  });

/**
 * getModelRegistryById
 * --------------------
 * Fetches a single module so the Edit form can be pre-filled.
 *
 * @param id database id of the module.
 * @returns the backend envelope holding that one module.
 */
export const getModelRegistryById = (id: number) =>
  apiHandler({
    url: `/parametermodel/getbyid/${id}`,
    method: "get",
  });

/**
 * listParameterModels
 * -------------------
 * Parameter Definitions available for the model registry dropdown — a module
 * always scores against one parameter definition, chosen from this list.
 *
 * @returns the backend envelope holding the list of parameter definitions.
 */
export const listParameterModels = () =>
  apiHandler({
    url: "/parametermodel/list",
    method: "get",
  });

/**
 * exportModelRegistry
 * -------------------
 * Downloads the whole module registry as a file. Uses the raw axios client
 * because the answer is a file rather than JSON.
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportModelRegistry = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/parametermodel/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });

/**
 * downloadModelRegistryTemplate
 * -----------------------------
 * Gets the blank spreadsheet used to import modules in bulk.
 *
 * @returns the axios response whose data is the template file.
 */
export const downloadModelRegistryTemplate = () =>
  api.get("/parametermodel/exportemptytemplate", {
    responseType: "blob",
    withCredentials: true,
  });
