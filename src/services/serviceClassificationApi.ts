/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceClassificationApi.ts file - server calls for service classifications
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceClassificationApi.ts — Service Classification service.
 *
 * Wraps the /serviceclassification endpoints used by the Service Classification
 * screen: a paged and searchable list, and create-or-update. Every call goes
 * through the shared apiHandler.
 */
import { apiHandler } from "./apiHandler";

/**
 * getServiceClassificationDetails
 * -------------------------------
 * Fetches one page of service classifications for the table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sort column, sort direction).
 * @returns the backend envelope holding the page of classification rows.
 */
export const getServiceClassificationDetails = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/serviceclassification/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * saveServiceClassification
 * -------------------------
 * Creates a new classification, or updates an existing one when the payload
 * carries an id — the backend uses the same endpoint for both.
 *
 * @param data the classification values collected by the form.
 * @returns the backend envelope holding the saved classification.
 */
export const saveServiceClassification = (data: any) =>
  apiHandler({
    url: "/serviceclassification/save",
    method: "post",
    data,
  });
