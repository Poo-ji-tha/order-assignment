/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  authApi.ts file - server calls for sign-in, Google sign-in and the current user
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * authApi.ts — Authentication service & user normalization.
 *
 * Wraps the /auth endpoints (login, current-user lookup) and exposes the
 * Google SSO authorization URL. Also provides normalizeAuthUser to coerce the
 * varied backend user/role shapes into a stable { username, roles } AuthUser.
 *
 *   POST /auth/login
 *   GET  /auth/getuserdetails
 *   (SSO) /oauth2/authorization/google
 */

import { apiHandler } from "./apiHandler";

/* Backend address, needed here to build the Google sign-in link below. */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL;

/** The tidy user shape the rest of the app works with. */
export type AuthUser = {
  username: string;
  roles: string[];
};

/**
 * asRecord
 * --------
 * Safely treats an unknown value as a plain object so we can read fields off
 * it without crashing when the backend sends null or a string.
 *
 * @param value anything at all.
 * @returns the value as an object, or an empty object when it is not one.
 */
const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {};

/**
 * normalizeRoles
 * --------------
 * Turns the role list into simple strings. The backend sends roles either as
 * plain text ("OA_ADMIN") or as objects with a name / roleName / authority
 * field, so both shapes are handled here.
 *
 * @param roles whatever the backend put in the roles field.
 * @returns a clean array of role names, with blanks removed.
 */
const normalizeRoles = (roles: unknown): string[] => {
  if (!Array.isArray(roles)) return []; // nothing usable

  return roles
    .map((role) => {
      // Simple case: already a plain role name.
      if (typeof role === "string") return role;

      // Object case: pick whichever name field is present.
      const roleRecord = asRecord(role);
      const name = roleRecord.name || roleRecord.roleName || roleRecord.authority;

      return typeof name === "string" ? name : "";
    })
    .filter(Boolean); // drop anything we could not read
};

/**
 * normalizeAuthUser
 * -----------------
 * Converts the many different user shapes the backend can return (login body,
 * SSO details call, nested "user" or "data" objects) into one predictable
 * { username, roles } object for the Redux auth slice.
 *
 * @param data raw user payload from a login or user-details response.
 * @returns the tidy AuthUser; falls back to the name "User" when none is found.
 */
export const normalizeAuthUser = (data: unknown): AuthUser => {
  const record = asRecord(data);

  // The real user object may be at the top level, or nested under user/data.
  const user = asRecord(record.user || record.data || data);

  // Try each known name field in turn until one has a value.
  const username =
    user.username ||
    user.email ||
    user.name ||
    user.fullName ||
    record.username ||
    record.email ||
    record.name;

  return {
    username: typeof username === "string" ? username : "User",
    roles: normalizeRoles(user.roles || record.roles || record.authorities),
  };
};

/**
 * loginApi
 * --------
 * Signs the user in with a username and password.
 *
 * @param data the credentials typed on the Login screen.
 * @returns the backend envelope, which also carries the JWT to store.
 */
export const loginApi = (data: {
  username: string;
  password: string;
}) =>
  apiHandler({
    url: "/auth/login",
    method: "post",
    data,
    // The Login screen shows its own messages, so no automatic pop-ups here.
    showSuccessToast: false,
    showErrorToast: false,
  });

/**
 * getUserDetailsApi
 * -----------------
 * Asks the server who the current user is. Used after the Google sign-in
 * redirect, when the app has a session but no user details yet.
 *
 * @returns the backend envelope holding the user record.
 */
export const getUserDetailsApi = () =>
  apiHandler({
    url: "/auth/getuserdetails",
    method: "get",
    showSuccessToast: false, // silent background call
  });

/**
 * Request a password-reset link for the given username/email.
 *   POST /auth/forgotpassword?username=<username>
 * Toasts are handled by the caller so the backend's own message is shown.
 *
 * @param username the account name or e-mail the link should be sent to.
 * @returns the backend envelope, whose message is shown on the next screen.
 */
export const forgotPasswordApi = (username: string) =>
  apiHandler({
    url: "/auth/forgotpassword",
    method: "post",
    params: { username },
    showSuccessToast: false,
    showErrorToast: false,
  });

/**
 * Reset the password using the token from the emailed reset link.
 *   POST /auth/resetpassword   body: { token, password }
 * Toasts are handled by the caller so the backend's own message is shown.
 *
 * @param token    one-time token taken from the reset link's query string.
 * @param password the new password the user typed.
 * @returns the backend envelope confirming the change.
 */
export const resetPasswordApi = (token: string, password: string) =>
  apiHandler({
    url: "/auth/resetpassword",
    method: "post",
    data: { token, password },
    showSuccessToast: false,
    showErrorToast: false,
  });

/**
 * Full address of the Google sign-in page. The Login screen sends the browser
 * here; Google then returns the user to the app with a session in place.
 * The replace() call strips a trailing slash so the URL never doubles up.
 */
export const googleSsoUrl = `${API_BASE_URL.replace(/\/$/, "")}/oauth2/authorization/google`;

export const logoutApi = () =>
  apiHandler({
    url: "/auth/logout",  
  method: "post",
  
  });