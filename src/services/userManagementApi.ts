/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  userManagementApi.ts file - server calls for users and roles
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * userManagementApi.ts — User Management & Roles service.
 *
 * Wraps the /registration and /roles endpoints: listing/fetching users,
 * creating/updating users, adding/removing user roles, the registration form
 * metadata, and CRUD over roles. All calls go through the shared apiHandler.
 *
 *   GET   /registration/users
 *   GET   /registration/users/{id}
 *   GET   /registration/users/{id}/roles
 *   POST  /registration/adduser
 *   POST  /registration/users/{id}/roles/add
 *   POST  /registration/users/{id}/roles/delete
 *   GET   /registration/registration-form
 *
 *   GET   /roles/list/{pageNo}/{pageSize}
 *   GET   /roles/{id}
 *   GET   /roles/getbyname/{name}
 *   POST  /roles/save
 */

/* ======== USERS ======== */

/**
 * getUsers
 * --------
 * Fetches the users shown on the Users tab.
 *
 * @param params optional search text, paging and sorting values.
 * @returns the backend envelope holding the user rows.
 */
export const getUsers = (params: Record<string, any> = {}) =>
  apiHandler({ url: "/registration/users", method: "get", params });

/**
 * getUserById
 * -----------
 * Fetches a single user so the Edit form can be pre-filled.
 *
 * @param id database id of the user.
 * @returns the backend envelope holding that one user.
 */
export const getUserById = (id: number) =>
  apiHandler({ url: `/registration/users/${id}`, method: "get" });

/**
 * getUserRoles
 * ------------
 * Fetches the roles currently granted to one user.
 *
 * @param id database id of the user.
 * @returns the backend envelope holding that user's roles.
 */
export const getUserRoles = (id: number) =>
  apiHandler({ url: `/registration/users/${id}/roles`, method: "get" });

/**
 * getRegistrationForm
 * -------------------
 * Fetches the option lists the Add User form needs (for example the roles
 * that may be granted), so the form does not hard-code them.
 *
 * @returns the backend envelope holding the form option lists.
 */
export const getRegistrationForm = () =>
  apiHandler({ url: "/registration/registration-form", method: "get" });

/**
 * createUser
 * ----------
 * Adds a new user account.
 *
 * @param data the user values collected by the Add User form.
 * @returns the backend envelope holding the created user.
 */
export const createUser = (data: unknown) =>
  apiHandler({ url: "/registration/adduser", method: "post", data });

/**
 * updateUser
 * ----------
 * Updates an existing user. It posts to the same endpoint as createUser —
 * the backend tells the two apart by the id in the payload.
 *
 * @param data the user values, including the id of the record to change.
 * @returns the backend envelope holding the updated user.
 */
export const updateUser = (data: unknown) =>
  apiHandler({ url: "/registration/adduser", method: "post", data });

/**
 * addRolesToUser
 * --------------
 * Grants one or more roles to a user.
 *
 * @param id    database id of the user.
 * @param roles role names to grant, comma-separated.
 * @returns the backend envelope confirming the change.
 */
export const addRolesToUser = (id: number, roles: string) =>
  apiHandler({
    url: `/registration/users/${id}/roles/add`,
    method: "post",
    params: { roles },
  });

/**
 * removeRolesFromUser
 * -------------------
 * Takes one or more roles away from a user.
 *
 * @param id    database id of the user.
 * @param roles role names to remove, comma-separated.
 * @returns the backend envelope confirming the change.
 */
export const removeRolesFromUser = (id: number, roles: string) =>
  apiHandler({
    url: `/registration/users/${id}/roles/delete`,
    method: "post",
    params: { roles },
  });

/* ======== ROLES ======== */

/**
 * getRoles
 * --------
 * Fetches one page of roles for the Roles tab.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @returns the backend envelope holding the page of role rows.
 */
export const getRoles = ({
  pageNo = 1,
  pageSize = 10,
}: { pageNo?: number; pageSize?: number } = {}) =>
  apiHandler({
    url: `/roles/list/${pageNo}/${pageSize}`,
    method: "get",
  });

/**
 * getRoleById
 * -----------
 * Fetches a single role so the Edit form can be pre-filled.
 *
 * @param id database id of the role.
 * @returns the backend envelope holding that one role.
 */
export const getRoleById = (id: number) =>
  apiHandler({ url: `/roles/${id}`, method: "get" });

/**
 * getRoleByName
 * -------------
 * Looks a role up by its name instead of its id.
 *
 * @param name role name; it is URL-encoded so spaces and symbols are safe.
 * @returns the backend envelope holding the matching role.
 */
export const getRoleByName = (name: string) =>
  apiHandler({
    url: `/roles/getbyname/${encodeURIComponent(name)}`,
    method: "get",
  });

/**
 * saveRole
 * --------
 * Creates a new role, or updates an existing one when the payload carries
 * an id.
 *
 * @param data the role values collected by the form.
 * @returns the backend envelope holding the saved role.
 */
export const saveRole = (data: unknown) =>
  apiHandler({ url: "/roles/save", method: "post", data });
