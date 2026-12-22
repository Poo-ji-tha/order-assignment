/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ExportButton.tsx file - toolbar button that downloads a table as Excel or CSV
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ExportButton.tsx — Shared "Export" dropdown button for DataTable toolbars.
 *
 * antd Button + Dropdown offering XLSX/CSV export. Calls the supplied `exporter`
 * (which returns an axios blob response), then streams the file to the browser
 * via triggerBlobDownload using `baseFileName`. Manages its own loading state.
 */
import { useState } from "react";
import { Button, Dropdown, message } from "antd";
import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import { triggerBlobDownload } from "../../utils/downloadFile";

export type ExportType = "XLSX" | "CSV";

type ExportFn = (
  exportType: ExportType,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
) => Promise<{ data: Blob; headers?: any }>;

type Props = {
  /** API call that returns a blob response (axios shape). */
  exporter: ExportFn;
  /** File name (without extension). */
  baseFileName: string;
  /**
   * Formats offered in the dropdown, in order. Defaults to Excel + CSV; pass a
   * narrower list where the backend only produces one (e.g. Coverage is
   * XLSX-only because of its nested priority sheet).
   */
  formats?: ExportType[];
};

/* File ending to put on the download for each format. */
const FILE_EXTENSION: Record<ExportType, string> = {
  XLSX: "xlsx",
  CSV: "csv",
};

/**
 * ExportButton
 * ------------
 * Shared "Export ▾" button — gradient blue/indigo styling, dropdown of XLSX/CSV.
 * Use in any DataTable's `toolbarActions` slot.
 *
 * Each page supplies its own export API call, so this one component serves
 * every table in the app.
 *
 * @param exporter     the API call that fetches the file.
 * @param baseFileName file name without its extension, e.g. "hubs".
 * @param formats      which formats to offer; defaults to Excel and CSV.
 * @returns the export button with its format dropdown.
 */
const ExportButton = ({
  exporter,
  baseFileName,
  formats = ["XLSX", "CSV"],
}: Props) => {
  // Drives the spinner on the button while the file is being fetched.
  const [exporting, setExporting] = useState(false);

  /**
   * handleExport
   * ------------
   * Fetches the file in the chosen format and hands it to the browser to save.
   *
   * @param type the format the user picked from the dropdown.
   * @returns nothing; success or failure is reported with a pop-up message.
   */
  const handleExport = async (type: ExportType) => {
    try {
      setExporting(true);

      // Ask the page's own API call for the file.
      const res = await exporter(type);

      // Hand the bytes to the browser, letting the server's content type win.
      triggerBlobDownload(
        res.data,
        `${baseFileName}.${FILE_EXTENSION[type]}`,
        res.headers?.["content-type"],
      );

      message.success(`Exported as ${type}`);
    } catch {
      message.error("Export failed");
    } finally {
      // Always stop the spinner, whether the export worked or not.
      setExporting(false);
    }
  };

  return (
    <Dropdown
      menu={{
        items: formats.map((format) => ({
          key: format,
          label: `Export as ${format}`,
        })),
        onClick: ({ key }) => handleExport(key as ExportType),
      }}
      trigger={["click"]}
      placement="bottomRight"
    >
      <Button
        loading={exporting}
        style={{
          background: "#fff",
          border: "1px dashed #d1d5db",
          borderRadius: "8px",
          color: "#374151",
          fontWeight: 500,
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          height: "36px",
          padding: "0 14px",
          boxShadow: "none",
        }}
      >
        <ArrowDownTrayIcon style={{ width: 16, height: 16 }} />
        Export All
        <ChevronDownIcon style={{ width: 14, height: 14 }} />
      </Button>
    </Dropdown>
  );
};

export default ExportButton;
