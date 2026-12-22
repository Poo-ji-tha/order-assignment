/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  auditApi.ts file - server calls for the system audit log
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * auditApi.ts — Audit log service.
 *
 * Wraps the /audit endpoints for the system audit trail: a paginated log
 * listing and the set of entity types available for filtering. All calls go
 * through the shared apiHandler.
 *
 *   GET /audit/list/{pageNo}/{pageSize}
 *   GET /audit/entitytypes
 */

/**
 * getAuditLogs
 * ------------
 * Fetches one page of the system change log — who changed what, and when.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   optional filters such as entity type and date range.
 * @returns the backend envelope holding the page of audit rows.
 */
export const getAuditLogs = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/audit/list/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getAuditEntityTypes
 * -------------------
 * Fetches the kinds of record that appear in the audit log (Hub, Partner,
 * Coverage and so on), used to fill the "Entity Type" filter.
 *
 * @returns the backend envelope holding the list of entity types.
 */
export const getAuditEntityTypes = () =>
  apiHandler({ url: "/audit/entitytypes", method: "get" });
