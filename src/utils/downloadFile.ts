/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  downloadFile.ts file - helper that saves a downloaded file to the user's computer
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * downloadFile — Blob download helper.
 *
 * triggerBlobDownload() turns an Axios blob response into a browser file
 * download, inferring the MIME type from the content-type header or filename
 * extension and cleaning up the temporary object URL afterwards.
 */
/**
 * triggerBlobDownload
 * -------------------
 * Takes the raw file data returned by an export API call and makes the browser
 * save it to disk, exactly as if the user had clicked a download link.
 *
 * @param blob              the file contents received from the server.
 * @param filename          the name the saved file should have, e.g. "hubs.xlsx".
 * @param contentTypeHeader optional content-type sent by the server; when it is
 *                          missing the type is guessed from the file extension.
 * @returns nothing.
 */
export const triggerBlobDownload = (
  blob: Blob,
  filename: string,
  contentTypeHeader?: string,
) => {
  // Prefer the server's content type; otherwise fall back to CSV or Excel.
  const type =
    contentTypeHeader ||
    (filename.endsWith(".csv")
      ? "text/csv"
      : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

  // Create blob with correct type
  const blobWithType = new Blob([blob], { type });
  const url = URL.createObjectURL(blobWithType);

  // Create anchor element with download attribute
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  link.style.position = "fixed"; // Ensure it's in the DOM tree

  // Add to body, trigger click, and cleanup
  document.body.appendChild(link);

  // Trigger download
  link.click();

  // Cleanup after download starts
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
};
