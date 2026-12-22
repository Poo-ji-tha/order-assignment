/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  store.ts file - Redux store setup that also saves the login state to the browser
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * store — Redux store configuration.
 *
 * Configures the Redux Toolkit store with a redux-persist-wrapped auth
 * reducer (persisted to localStorage), ignores persist action types in the
 * serializable check, and exports the store, persistor, and RootState /
 * AppDispatch types.
 */
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./auth/authSlice";
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from "redux-persist";
import storage from "redux-persist/lib/storage";

/**
 * How redux-persist saves the state. Everything under this key is written to
 * the browser's localStorage, so a page refresh keeps the user signed in.
 */
const persistConfig = {
  key: "root", // Usually 'root' is standard if it's the main config
  storage,
  // Removed blacklist: ["auth"] so that it actually saves!
};

/* Wrap the plain auth reducer so its state is saved and restored automatically. */
const persistedAuthReducer = persistReducer(persistConfig, authReducer);

/**
 * The single Redux store for the whole app. Components read from it with
 * useSelector and write to it with useDispatch.
 */
export const store = configureStore({
  reducer: {
    auth: persistedAuthReducer, // only the auth slice exists today
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types dispatched by redux-persist
        // (they carry internal values that are not plain JSON).
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

/* Handle used by <PersistGate> in main.tsx to wait for the saved state to load. */
export const persistor = persistStore(store);

/** Type of the whole store state - use it when typing useSelector callbacks. */
export type RootState = ReturnType<typeof store.getState>;

/** Type of the dispatch function - use it when typing useDispatch. */
export type AppDispatch = typeof store.dispatch;
