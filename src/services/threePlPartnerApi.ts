/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  threePlPartnerApi.ts file - server calls for 3PL partners
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
// threePlPartnerApi.ts

import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * threePlPartnerApi.ts — 3PL Partner service.
 *
 * All API calls for 3PL partner operations: paginated/searchable/sortable
 * list, create-or-update, and fetch by id (for the edit form). Export uses the
 * raw `api` client for the file blob; the rest go through the shared apiHandler,
 * keeping API logic separated from UI components.
 *
 *   GET  /partner/showdata/{pageNo}/{pageSize}
 *   POST /partner/save
 *   GET  /partner/getbyid/{id}
 *   GET  /partner/export?exportType=XLSX|CSV
 */

/**
 * ============================================
 * GET LIST OF PARTNERS
 * ============================================
 * 
 * Fetches paginated list of 3PL partners.
 * 
 * Params:
 * - pageNo (default: 1)
 * - pageSize (default: 10)
 * - params (optional):
 *    - search (string)
 *    - sortBy (string)
 *    - sortDir ("asc" | "desc")
 * 
 * Behavior:
 * - Pagination is always sent in URL
 * - Filters & sorting are sent conditionally in query params
 * 
 * Example API:
 * GET /partner/showdata/1/10?search=test&sortBy=name&sortDir=asc
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   optional search text and sorting values.
 * @returns the backend envelope holding the page of partner rows.
 */
export const getThreePLPartners = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/partner/showdata/${pageNo}/${pageSize}`, // required pagination path
    method: "get",
    params, // optional query params (search, sorting)
  });

/**
 * ============================================
 * CREATE / UPDATE PARTNER
 * ============================================
 * 
 * This API handles both:
 * - Create (when id is NOT provided)
 * - Update (when id is provided)
 * 
 * Payload:
 * {
 *   id?: number,
 *   name: string,
 *   partnerType: string,
 *   active: boolean
 * }
 * 
 * Backend Behavior:
 * - Returns status inside response body
 *   (e.g., "OK" or "BAD_REQUEST")
 * - HTTP status is always 200 → must handle manually
 *
 * @param data the partner values collected by the form.
 * @returns the backend envelope holding the saved partner.
 */
export const createThreePLPartner = (data: unknown) =>
  apiHandler({
    url: "/partner/save",
    method: "post",
    data,
  });

/**
 * ============================================
 * GET PARTNER BY ID
 * ============================================
 * 
 * Fetches a single partner's details by ID.
 * 
 * Used for:
 * - Prefilling form in edit mode
 * 
 * Params:
 * - id (number)
 * 
 * Example API:
 * GET /partner/getbyid/123
 *
 * @param id database id of the partner.
 * @returns the backend envelope holding that one partner.
 */
export const getThreePLPartnerById = (id: number) =>
  apiHandler({
    url: `/partner/getbyid/${id}`,
    method: "get",
  });

/**
 * ============================================
 * EXPORT PARTNERS
 * ============================================
 * GET /partner/export?exportType=XLSX|CSV
 * Returns a binary blob (Excel or CSV).
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportThreePLPartners = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/partner/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });