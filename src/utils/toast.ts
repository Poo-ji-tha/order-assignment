/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  toast.ts file - helper that shows a short success or error message
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * toast — Thin wrapper around react-hot-toast.
 *
 * showToast() emits a success or error toast with the app's standard duration
 * and position, giving call sites a single consistent notification helper.
 */
import toast from "react-hot-toast";

/**
 * showToast
 * ---------
 * Shows a small pop-up message in the top-right corner of the screen so every
 * part of the app gives feedback in the same style.
 *
 * @param type    "success" for a green message, "error" for a red one.
 * @param message the text to show the user.
 * @returns nothing.
 */
export const showToast = (type: "success" | "error", message: string) => {
  toast[type](message, {
    duration: 3000, // hide automatically after 3 seconds
    position: "top-right", // same corner everywhere in the app
  });
};
