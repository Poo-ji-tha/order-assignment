/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  permissions.ts file - helper that works out what the signed-in user is allowed to do
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * permissions — role-based access derived from the user's OA_* roles.
 *
 * Access level precedence (highest wins when a user has several):
 *   OA_ADMIN / SUPER_ADMIN → admin   — add/edit everything + the admin-only areas
 *   OA_EDITOR              → editor  — add/edit everything, no admin-only areas
 *   OA_VIEWER / anything   → viewer  — read-only (no add/edit, no admin-only areas)
 *
 * Consumed by the shared table buttons (Edit / Add / Status toggle), the
 * sidebar (hides admin-only items) and the route table (redirects everyone
 * else away from the admin-only paths).
 */
import { useSelector } from "react-redux";

export type AccessLevel = "admin" | "editor" | "viewer";

/**
 * Routes only OA_ADMIN / SUPER_ADMIN may see: the whole Algorithm Config
 * section, Version History + Profile Diff Viewer from Audit & Versioning
 * (System Change Log stays visible to everyone) and User Management.
 *
 * Single source of truth — the sidebar filters on it and AppRoutes guards on
 * it, so a path added here is hidden and blocked in one step.
 */
export const ADMIN_ONLY_PATHS = [
  "/order-types",
  "/algorithm-profiles",
  "/parameter-definitions",
  "/version-history",
  "/profile-diff",
  "/users",
  "/model-registry"
] as const;

/**
 * isAdminOnlyPath
 * ---------------
 * Checks whether a route belongs to the admin-only list. The check is
 * prefix-aware so child routes such as "/users/5" are covered too.
 *
 * @param path route path to test, e.g. "/users".
 * @returns true when only an admin may open that route.
 */
export const isAdminOnlyPath = (path: string) =>
  ADMIN_ONLY_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * usePermissions
 * --------------
 * React hook that reads the signed-in user's roles from Redux and turns them
 * into simple yes/no answers the UI can use directly.
 *
 * @returns an object with the access level plus ready-made permission flags.
 */
export const usePermissions = () => {
  // Roles come from the persisted auth slice; treat a missing list as empty.
  const roles =
    useSelector((s: any) => s.auth.roles as string[] | undefined) ?? [];

  // Compare in upper case so "oa_admin" and "OA_ADMIN" behave the same.
  const up = roles.map((r) => String(r).toUpperCase());

  // Highest matching role wins: admin > editor > viewer.
  const level: AccessLevel =
    up.includes("OA_ADMIN") || up.includes("SUPER_ADMIN")
      ? "admin"
      : up.includes("OA_EDITOR")
        ? "editor"
        : "viewer";

  const isAdmin = level === "admin";

  return {
    level,
    isAdmin,
    /** Can create / edit / delete / toggle records (admin + editor). */
    canMutate: level === "admin" || level === "editor",
    /** Can access the User Management area (admin only). */
    canManageUsers: isAdmin,
    /** Can access the Algorithm Config section (admin only). */
    canViewAlgorithmConfig: isAdmin,
    /** Can access Version History / Profile Diff Viewer (admin only). */
    canViewVersioning: isAdmin,
    /** True when the given route is visible to this user. */
    canAccessPath: (path: string) => isAdmin || !isAdminOnlyPath(path),
  };
};
