/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  main.tsx file - start-up file that mounts the app with the Redux store
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * main — Application bootstrap / entry point.
 *
 * Mounts <App /> into the #root element, wrapping it in the Redux Provider and
 * redux-persist PersistGate (with a loading fallback). StrictMode is
 * intentionally omitted; see the note below.
 */
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { Provider } from "react-redux";
import { store, persistor } from "./app/store";

import { PersistGate } from "redux-persist/integration/react";

// NOTE: <StrictMode> intentionally double-mounts components in dev, which makes
// every useEffect-driven API call fire twice. Removed so the network panel
// reflects real traffic. It only affected development — production builds
// already ran effects once.
createRoot(document.getElementById("root")!).render(
  <Provider store={store}>
    <PersistGate loading={<div>Loading...</div>} persistor={persistor}>
      <App />
    </PersistGate>
  </Provider>,
);
