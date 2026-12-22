/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  apiHandler.ts file - common wrapper that runs a request and shows success / error messages
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * apiHandler.ts — Shared async wrapper around the axios `api` client.
 *
 * Centralizes request execution, success/error toast handling (react-hot-toast)
 * and axios error-message extraction for all service modules. Re-throws errors
 * after surfacing them so callers can still react. Toggle toasts per-call via
 * showSuccessToast / showErrorToast.
 */

import api from "./api";
import toast from "react-hot-toast";
import axios from "axios";

/** Everything a service module can pass when it asks for one HTTP call. */
type ApiOptions = {
  url: string; // endpoint path, e.g. "/hub/showdata"
  method?: "get" | "post" | "put" | "delete"; // defaults to "get"
  data?: unknown; // request body (POST / PUT)
  params?: unknown; // query-string values
  successMessage?: string; // green toast text shown when the call works
  errorMessage?: string; // fallback red toast text when the call fails
  withCredentials?: boolean; // send cookies along with the request

  // ✅ control toast behavior
  showSuccessToast?: boolean; // set false for silent background calls
  showErrorToast?: boolean; // set false when the page shows its own error
};

/**
 * apiHandler
 * ----------
 * Runs one HTTP request and takes care of the parts every service needs:
 * showing a success or error pop-up, and turning the many different error
 * shapes the backend can send into one readable sentence.
 *
 * @param options see ApiOptions above.
 * @returns the response body (the backend's { status, message, data } envelope).
 * @throws  the original error, with its message replaced by the readable one,
 *          so the calling page can still react to a failure.
 */
export const apiHandler = async ({
  url,
  method = "get",
  data,
  params,
  successMessage,
  errorMessage,
  withCredentials = true,
  showSuccessToast = true,
  showErrorToast = true,
}: ApiOptions) => {
  try {
    // Send the request through the shared axios client (adds the auth header).
    const res = await api({
      url,
      method,
      data,
      params,
      withCredentials,
    });

    // ✅ Only show success toast if explicitly allowed
    if (showSuccessToast && successMessage) {
      toast.success(successMessage);
    }

    // Hand the body back; the calling service decides how to unwrap it.
    return res.data;
  } catch (error: unknown) {
    // Start from the caller's fallback text, then try to do better below.
    let message = errorMessage || "Something went wrong";

    if (axios.isAxiosError(error)) {
      const responseData = error.response?.data;

      // Always prefer the backend's own message over Axios's generic
      // "Request failed with status code NNN" wording.
      if (typeof responseData === "string" && responseData.trim()) {
        // Backend sent a plain-text error body, e.g. "Invalid username or password"
        message = responseData.trim();
      } else if (responseData && typeof responseData === "object") {
        // Backend sent a JSON envelope, e.g.
        // { status: "BAD_REQUEST", message: "Error saving role: Role already exists.", data: null }
        const body = responseData as { message?: unknown; error?: unknown };

        if (typeof body.message === "string" && body.message.trim()) {
          message = body.message.trim();
        } else if (typeof body.error === "string" && body.error.trim()) {
          message = body.error.trim();
        } else {
          // Backend responded but didn't include a usable message field.
          message = errorMessage || "API request failed";
        }
      } else if (error.response) {
        // Backend responded (has a status code) but sent no parsable body.
        message = errorMessage || "API request failed";
      } else {
        // No response at all — genuine network/timeout/CORS failure, the
        // one case where there's truly no backend message to show.
        message =
          errorMessage ||
          error.message ||
          "Network error. Please check your connection and try again.";
      }
    } else if (error instanceof Error) {
      // Not an axios failure at all (e.g. a coding error) - use its own text.
      message = error.message;
    }

    // ✅ Only show error toast if explicitly allowed
    if (showErrorToast) {
      toast.error(message);
    }

    // Rewrite the thrown error's message so ANY caller that reads
    // error.message directly (instead of re-parsing error.response.data
    // itself) also gets the backend's real message — never Axios's raw
    // "Request failed with status code NNN" text.
    if (error instanceof Error) {
      error.message = message;
    }

    // Re-throw so the page can stop its spinner / keep the modal open.
    throw error;
  }
};

export default apiHandler;