/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  auth.ts file - helpers that store, read and clear the sign-in token
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * auth — Client-side auth cookie + bearer-token helpers.
 *
 * Detects/clears well-known auth cookies and stores the JWT (returned in the
 * login body) in localStorage so the axios request interceptor can attach it
 * as a Bearer header. See notes below for why token storage is needed.
 */

/**
 * Auth cookie helpers.
 *
 * Note: the backend sets the auth cookie HttpOnly, so JS can't read its value
 * directly. We can only detect the presence of *non-HttpOnly* indicator
 * cookies (e.g. a public `auth=1` flag the backend may also set), or fall
 * back to Redux state (set on successful login and persisted via redux-persist).
 *
 * `hasAuthCookie()` therefore returns true if ANY of the well-known cookie
 * names exist in document.cookie. If your backend uses a different name,
 * add it to AUTH_COOKIE_NAMES.
 */
/* Cookie names the backend is known to use for the session. */
const AUTH_COOKIE_NAMES = ["token", "authToken", "JSESSIONID", "access_token"];

/**
 * hasAuthCookie
 * -------------
 * Tells whether the browser is currently holding any readable session cookie.
 *
 * @returns true when at least one known auth cookie exists and is not blank.
 */
export const hasAuthCookie = (): boolean => {
  // Guard for non-browser environments (there is no document during SSR/tests).
  if (typeof document === "undefined") return false;

  // document.cookie is one long "a=1; b=2" string, so split it into entries.
  const cookies = document.cookie.split(";").map((c) => c.trim());

  return cookies.some((c) => {
    const [name, value] = c.split("=");
    // Only count a cookie we recognise AND that still carries a value.
    return AUTH_COOKIE_NAMES.includes(name) && value && value !== "";
  });
};

/**
 * clearClientCookies
 * ------------------
 * Deletes every known auth cookie that JavaScript is allowed to touch.
 * Used on sign-out and whenever the server rejects us with a 401.
 *
 * @returns nothing.
 */
export const clearClientCookies = () => {
  if (typeof document === "undefined") return;

  AUTH_COOKIE_NAMES.forEach((name) => {
    // Setting a cookie with a past expiry date is the standard way to delete it.
    document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  });
};

/**
 * Bearer-token storage.
 *
 * The backend sets the JWT as a `SameSite=None` cookie WITHOUT the `Secure`
 * flag, so browsers reject it and never send it back — every protected request
 * then 401s. The login response also returns the same JWT in its body, and the
 * API accepts it via the `Authorization: Bearer` header, so we store that token
 * and attach it on every request (see the request interceptor in services/api).
 */
/* Key under which the JWT is kept in the browser's localStorage. */
const AUTH_TOKEN_KEY = "oa_auth_token";

/**
 * setAuthToken
 * ------------
 * Saves the JWT returned by the login call so it survives a page refresh.
 *
 * @param token JWT string taken from the /auth/login response body.
 * @returns nothing.
 */
export const setAuthToken = (token: string) => {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(AUTH_TOKEN_KEY, token);
};

/**
 * getAuthToken
 * ------------
 * Reads the saved JWT. The axios request interceptor calls this before every
 * request so it can add the "Authorization: Bearer <token>" header.
 *
 * @returns the stored token, or null when the user is not signed in.
 */
export const getAuthToken = (): string | null => {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
};

/**
 * clearAuthToken
 * --------------
 * Removes the saved JWT. Called on sign-out and on any 401 response.
 *
 * @returns nothing.
 */
export const clearAuthToken = () => {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(AUTH_TOKEN_KEY);
};
