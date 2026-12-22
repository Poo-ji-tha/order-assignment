/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  assignmentLogApi.ts file - server calls for the assignment log and order trace
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * assignmentLogApi.ts — Assignment log service.
 *
 * Wraps the /assignmentlog endpoints for browsing the assignment audit trail,
 * inspecting a single log entry, tracing an order's assignment, and exporting
 * logs as a file blob (via the raw `api` client for blob download).
 *
 *   GET  /assignmentlog/showdata/{pageNo}/{pageSize}
 *   GET  /assignmentlog/getbyid/{id}
 *   GET  /assignmentlog/trace/{orderId}
 *   GET  /assignmentlog/export?exportType=XLSX|CSV
 */

/**
 * getAssignmentLogs
 * -----------------
 * Fetches one page of the assignment log — every order the engine has handled.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sorting).
 * @returns the backend envelope holding the page of log rows.
 */
export const getAssignmentLogs = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/assignmentlog/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getAssignmentLogById
 * --------------------
 * Fetches a single log entry with its full detail.
 *
 * @param id database id of the log entry.
 * @returns the backend envelope holding that one entry.
 */
export const getAssignmentLogById = (id: number) =>
  apiHandler({ url: `/assignmentlog/getbyid/${id}`, method: "get" });

/**
 * traceAssignment
 * ---------------
 * Replays how the engine decided a past order: the steps it took, the hubs it
 * looked at and the scores it gave them. Feeds the Assignment Trace screen.
 *
 * @param orderId reference of the order to trace (URL-encoded for safety).
 * @returns the backend envelope holding the trace steps.
 */
export const traceAssignment = (orderId: string) =>
  apiHandler({
    url: `/assignmentlog/trace/${encodeURIComponent(orderId)}`,
    method: "get",
  });

/**
 * exportAssignmentLogs
 * --------------------
 * Downloads the assignment log as a file. Uses the raw axios client because
 * the answer is a file rather than JSON.
 *
 * @param type "XLSX" for Excel or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportAssignmentLogs = async (
  type: "XLSX" | "CSV",
) => {
  return api.get(`/assignmentlog/export?format=${type}`, {
    responseType: "blob", // keep the bytes as a file
  });
};
