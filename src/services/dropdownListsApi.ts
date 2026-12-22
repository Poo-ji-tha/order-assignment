/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  dropdownListsApi.ts file - server calls that fill the shared dropdown lists
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * dropdownListsApi.ts — Shared dropdown lookups.
 *
 * Small helpers that fetch reference lists used to populate select/dropdown
 * controls across the app. Calls go through the shared apiHandler.
 *
 *   GET /partner/list
 */

import { apiHandler } from "./apiHandler";

/**
 * listOfPlPartners
 * ----------------
 * Fetches every 3PL partner as a simple list. Several screens use it to fill
 * their "Service Provider" / "Partner" dropdown.
 *
 * @returns the backend envelope holding the list of partners.
 */
export const listOfPlPartners = () =>
  apiHandler({
    url: "/partner/list",
    method: "get",
  });
