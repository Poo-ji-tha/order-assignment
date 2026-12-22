/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  api.ts file - shared HTTP client that adds the login token and handles 401 errors
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * api.ts — Shared axios client & auth interceptors.
 *
 * Creates the base axios instance (VITE_API_BASE_URL, JSON, withCredentials)
 * used by every service module. A request interceptor attaches the JWT as a
 * Bearer token; a response interceptor handles 401s by verifying the session,
 * then clearing local auth state (cookies/token/Redux) and redirecting to
 * /login. Depends on the Redux store, authSlice, and utils/auth helpers.
 */

import axios from "axios";
import { store } from "../app/store";
import { logout } from "../app/auth/authSlice";
import { clearClientCookies, clearAuthToken, getAuthToken } from "../utils/auth";

/* Backend address, taken from .env; falls back to the test environment. */
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL;

/**
 * The one axios client the whole app shares. Every service module imports it
 * (directly or through apiHandler), so settings applied here apply everywhere.
 */
const api = axios.create({
  baseURL: API_BASE_URL, // so services can pass short paths like "/hub/showdata"
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // include auth cookie on every request
});

/**
 * Request interceptor — attach the JWT as a Bearer token.
 *
 * The backend's auth cookie is dropped by the browser (SameSite=None without
 * Secure), so we authenticate via the Authorization header instead, using the
 * token returned in the login response body.
 *
 * @param config the request axios is about to send.
 * @returns the same request with the Authorization header added when we have a token.
 */
api.interceptors.request.use((config) => {
  const token = getAuthToken(); // read the JWT saved at login
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config; // must always return the (possibly edited) request
});

/**
 * 401 interceptor — when the server says the session is gone, clear local
 * auth state so the next render shows the NotAuthenticated screen instead
 * of stale "logged in" UI driven by persisted Redux state.
 *
 * Skipped on the login endpoint so bad credentials don't trigger a logout.
 *
 * @param response passed straight through when the call succeeded.
 * @param error    the failed call; inspected for a 401 status.
 * @returns a rejected promise so the calling service still sees the failure.
 */
api.interceptors.response.use(
  (response) => response, // success path: nothing to do
  async (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url || "";

    // A 401 from the login/user-details calls means "wrong credentials",
    // not "session expired", so those must not sign the user out.
    const isAuthEndpoint =
      url.includes("/auth/login") || url.includes("/auth/getuserdetails");

    if (status === 401 && !isAuthEndpoint) {
      try {
        // Double-check with the server before throwing the session away -
        // a single endpoint may 401 for its own reasons.
        const token = getAuthToken();
        await axios.get(`${API_BASE_URL}/auth/getuserdetails`, {
          withCredentials: true,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });

        /* Secondary guard: sends the user to the /unauth screen if a later
         * call is refused as well. Left as-is - existing behaviour. */
        api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;

    switch (status) {
      case 401:
        clearClientCookies(); // drop readable auth cookies
        clearAuthToken(); // drop the saved JWT
        store.dispatch(logout()); // reset the Redux auth slice
        window.location.replace("/unauth"); // show the access-denied screen
        break;

      default:
        break;
    }

    return Promise.reject(error);
  }
);
        // The session is still valid, so let the original error bubble up.
        return Promise.reject(error);
      } catch {
        // Session really is gone; fall through to clear local auth state.
      }

      // Wipe every trace of the old session before redirecting.
      clearClientCookies();
      clearAuthToken();
      store.dispatch(logout());

      // Hard-redirect from non-React code so the user lands on the login page
      // with the unauthorized banner. Skip if we're already there.
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.replace("/login?reason=unauthorized");
      }
    }

    // Always reject so the calling page knows the request failed.
    return Promise.reject(error);
  },
);

export default api;
