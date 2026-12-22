/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  sse.ts file - helper that listens to live server progress updates
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * sse — Authenticated Server-Sent Events helper.
 *
 * The browser's native `EventSource` cannot send an `Authorization` header, so
 * it can't carry our Bearer token — and the auth cookie is rejected by the
 * browser (SameSite=None without Secure), which makes SSE endpoints 401. This
 * helper streams an SSE endpoint via `fetch` instead, attaching the JWT as a
 * Bearer header, parsing `data:` frames, and returning a handle with `close()`
 * (which aborts the request) so callers can use it like an EventSource.
 */
import { getAuthToken } from "./auth";

/* Backend address; falls back to the test environment when no .env value is set. */
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL;

/** What subscribeSse hands back so the caller can stop listening. */
export type SseHandle = { close: () => void };

/**
 * subscribeSse
 * ------------
 * Opens a live "server sent events" stream and calls back once for every
 * message the server pushes. Used by the bulk-import screens to show progress.
 *
 * @param path      SSE endpoint, either a full URL or a path such as "/hub/progress".
 * @param onMessage called for each message; receives parsed JSON when possible,
 *                  otherwise the raw text.
 * @returns a handle whose close() stops the stream (call it when unmounting).
 */
export const subscribeSse = (
  path: string,
  onMessage: (msg: any) => void,
): SseHandle => {
  // AbortController is what lets close() cancel the still-open fetch.
  const controller = new AbortController();
  const token = getAuthToken();

  // Accept both a ready-made URL and a relative path.
  const url = path.startsWith("http")
    ? path
    : `${API_BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;

  // Run the read loop in the background so the caller gets its handle at once.
  (async () => {
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "text/event-stream",
          // Native EventSource cannot send headers, which is why we use fetch.
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        signal: controller.signal,
      });

      // Nothing to read if the server refused or sent no body.
      if (!res.ok || !res.body) return;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      // Read the stream chunk-by-chunk and emit one message per SSE frame
      // (frames are separated by a blank line).
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;

        // Add the new chunk to whatever was left over from the last read.
        buffer += decoder.decode(value, { stream: true }).replace(/\r/g, "");

        // A blank line marks the end of a frame; handle every complete one.
        let sep: number;
        while ((sep = buffer.indexOf("\n\n")) !== -1) {
          const frame = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);

          // Keep only the "data:" lines and strip that prefix off each one.
          const data = frame
            .split("\n")
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).replace(/^ /, ""))
            .join("\n");

          if (!data) continue;

          // Most frames are JSON; fall back to raw text if parsing fails.
          try {
            onMessage(JSON.parse(data));
          } catch {
            onMessage(data);
          }
        }
      }
    } catch {
      /* aborted (close()) or network error — nothing to surface */
    }
  })();

  // Aborting the fetch is what actually closes the connection.
  return { close: () => controller.abort() };
};
