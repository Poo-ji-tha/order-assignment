/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  useOnline.ts file - React hook that reports whether the browser is online
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * useOnline — Network connectivity hook.
 *
 * React hook that tracks navigator.onLine and re-renders on the browser's
 * online/offline events, used to gate the app behind an offline screen.
 */
import { useEffect, useState } from "react";

/**
 * useOnline
 * ---------
 * React hook that reports whether the browser currently has a network
 * connection, and re-renders the component whenever that changes. AppRoutes
 * uses it to swap the whole app for the "You're offline" screen.
 *
 * @returns true while the browser is online, false while it is offline.
 */
export const useOnline = (): boolean => {
  // Start from the browser's current status (default to online outside a browser).
  const [online, setOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    // The browser fires these two events whenever connectivity changes.
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Remove the listeners when the component goes away, to avoid leaks.
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []); // empty list -> attach the listeners only once

  return online;
};
