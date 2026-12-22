/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  authSlice.ts file - Redux slice that remembers the signed-in user and roles
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * authSlice — Redux Toolkit auth slice.
 *
 * Holds the authenticated user (username, roles, isAuthenticated) and exposes
 * setUser (on successful login) and logout (resets to initial state) actions.
 * Persisted via redux-persist; serves as the client-side auth gate.
 */
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

/** Everything the app remembers about the person who is signed in. */
type AuthState = {
  username: string | null; // display name shown in the header
  roles: string[]; // OA_ADMIN / OA_EDITOR / OA_VIEWER
  isAuthenticated: boolean; // used by the route guard
};

/** Data handed to the setUser action after a successful sign-in. */
type UserPayload = {
  username: string;
  roles: string[];
};

/** Signed-out state; also the state we return to on logout. */
const initialState: AuthState = {
  username: null,
  roles: [],
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    /**
     * setUser
     * -------
     * Stores the signed-in user and marks the session as authenticated.
     * Dispatched by the Login screen once the server accepts the credentials.
     *
     * @param state   current auth state (edited in place by Redux Toolkit).
     * @param action  carries { username, roles } from the login response.
     * @returns nothing; the state object is updated directly.
     */
    setUser: (state, action: PayloadAction<UserPayload>) => {
      state.username = action.payload.username;
      state.roles = action.payload.roles;
      state.isAuthenticated = true;
    },

    /**
     * logout
     * ------
     * Wipes the session by returning the state to its signed-out defaults.
     * Dispatched on sign-out and by the 401 handler in services/api.ts.
     *
     * @returns the initial (signed-out) auth state.
     */
    logout: () => initialState, // ✅ clean reset
  },
});

/* Action creators used by the Login screen, the header and the 401 handler. */
export const { setUser, logout } = authSlice.actions;

/* The reducer itself, registered under the "auth" key in the store. */
export default authSlice.reducer;
