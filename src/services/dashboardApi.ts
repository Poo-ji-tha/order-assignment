/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  dashboardApi.ts file - server call that returns the dashboard totals
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * dashboardApi.ts — Dashboard summary service.
 *
 * Wraps the /dashboard/stats endpoint that returns aggregate counts
 * (partners, profiles, coverage entries, roles, hubs) for the dashboard,
 * typed as DashboardStats. Calls go through the shared apiHandler.
 *
 *   GET /dashboard/stats
 */

/** The set of totals shown on the dashboard cards. */
export type DashboardStats = {
  totalPartners: number; // all 3PL partners on record
  activePartners: number; // of those, how many are switched on
  totalProfiles: number; // algorithm profiles that have been built
  totalCoverageEntries: number; // postal-code to hub coverage rows
  totalRoles: number; // roles defined in User Management
  totalHubs: number; // distribution hubs on record
};

/**
 * getDashboardStats
 * -----------------
 * Fetches the totals shown on the dashboard cards in one call.
 *
 * @returns the backend envelope holding a DashboardStats object.
 */
export const getDashboardStats = () =>
  apiHandler({ url: "/dashboard/stats", method: "get" });
