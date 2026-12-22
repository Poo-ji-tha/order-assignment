/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  assignmentLogData.tsx file - row shape and table columns for the assignment log
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * assignmentLogData — Assignment Log table types + column defs.
 *
 * Defines the AssignmentLog row shape and the TanStack column definitions
 * used to render the assignment-execution log grid.
 */

import type { ColumnDef } from "@tanstack/react-table";
import { Button, Popover } from "antd";
import { CopyOutlined } from "@ant-design/icons";
import { useState } from "react";

/** One row of the Assignment Log - a single order the engine has handled. */
export type AssignmentLog = {
  id: number;
  orderId: string;
  orderNumber: string;
  orderType: string;
  orderWarranty: string | null;
  serviceType: string;
  productType: string | null;
  serviceCategory: string | null;
  sfdcOrderLink: string | null;
  customerPostalCode: {
    zipCode: string;
    countryId?: number | null;
    stateId?: number | null;
    cityId?: number | null;
  } | null;
  profileUsed: string | null;
  versionUsed: number | null;
  errorStatus: string | null;
  errorMessage: string | null;
  partnerAssigned: { name: string } | null;
  partnerHubAssigned: { name: string; address?: string | null } | null;
  orderDate: string;

  // Resolved client-side from customerPostalCode IDs
  countryName?: string | null;
  stateName?: string | null;
  cityName?: string | null;
};

/**
 * typeColor
 * ---------
 * Picks the pill colour for an order type, so the log is easier to scan.
 *
 * @param t the order type name, e.g. "Installation".
 * @returns Tailwind classes for that type; grey for anything unrecognised.
 */
const typeColor = (t: string) =>
  ({
    Installation: "bg-blue-50 text-blue-700",
    Relocation: "bg-purple-50 text-purple-700",
    Replacement: "bg-amber-50 text-amber-700",
    Repair: "bg-green-50 text-green-700",
  })[t] || "bg-gray-50 text-gray-700";

/**
 * dash
 * ----
 * Shows a dash instead of an empty cell, so blank values still line up.
 *
 * @param v any cell value.
 * @returns the value as text, or "-" when it is null, undefined or blank.
 */
const dash = (v: unknown) =>
  v === null || v === undefined || v === "" ? "-" : String(v);

/**
 * fmtDate
 * -------
 * Turns the timestamp the backend sends into a short readable date and time
 * in the viewer's own locale.
 *
 * @param v the raw date value from the API.
 * @returns a formatted date, the original text if it cannot be parsed, or "-".
 */
const fmtDate = (v: unknown) => {
  if (!v) return "-"; // nothing to show

  const d = new Date(String(v));

  // Guard against a value the Date constructor could not understand.
  if (Number.isNaN(d.getTime())) return String(v);

  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/**
 * Error message cell
 *
 * - Table: single-line truncated message with ...
 * - Popup: wider popup with fixed-height scrollable content
 * - Copy button: copies the complete original error message
 *
 * @param value the error text for this row; null means the order succeeded.
 * @returns a green dash for a clean row, otherwise the clickable red message.
 */
const ErrorMessageCell = ({ value }: { value: string | null }) => {
  // Tracks whether the copy button was just pressed, to swap its label.
  const [copied, setCopied] = useState(false);

  // No error on this row - show a green dash and stop here.
  if (!value) {
    return <span className="text-green-700">-</span>;
  }

  /**
   * handleCopy
   * ----------
   * Puts the full error text on the clipboard and briefly changes the button
   * label to "Copied!" so the user gets feedback.
   *
   * @returns nothing.
   */
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);

      setCopied(true);

      // Change the label back after a moment.
      setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch (error) {
      // The browser can block clipboard access; log it and carry on.
      console.error("Failed to copy error message:", error);
    }
  };

  // What appears inside the popup when the message is clicked.
  const popupContent = (
    <div className="w-[600px] max-w-[70vw]">
      {/* Message */}
      <div
        className="
          h-[220px]
          overflow-y-auto
          overflow-x-hidden
          rounded-md
          border
          border-gray-200
          bg-gray-50
          p-3
          text-xs
          leading-5
          text-gray-700
          whitespace-pre-wrap
          break-words
        "
      >
        {value}
      </div>

      {/* Copy button */}
      <div className="mt-3 flex justify-end">
        <Button
          size="small"
          icon={<CopyOutlined />}
          onClick={handleCopy}
        >
          {copied ? "Copied!" : "Copy Entire Message"}
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      trigger="click"
      title="Error Message"
      content={popupContent}
      placement="left"
      overlayInnerStyle={{
        padding: "12px",
      }}
    >
      <span
        className="
          block
          w-[320px]
          max-w-[320px]
          cursor-pointer
          truncate
          whitespace-nowrap
          text-xs
          text-red-600
          hover:underline
        "
        title="Click to view full error message"
      >
        {value}
      </span>
    </Popover>
  );
};

/**
 * Columns of the Assignment Log table, left to right: what the order was,
 * where it was going, which profile decided it, who won it, and whether
 * anything went wrong.
 */
export const assignmentLogColumns: ColumnDef<AssignmentLog>[] = [
  {
    header: "ORDER NUMBER",
    accessorKey: "orderNumber",
    cell: (info) => (
      <span className="font-mono">{dash(info.getValue())}</span>
    ),
  },

  {
    header: "ORDER DATE",
    accessorKey: "orderDate",
    cell: (info) => (
      <span className="whitespace-nowrap text-xs text-gray-500">
        {fmtDate(info.getValue())}
      </span>
    ),
  },

  {
    header: "ORDER TYPE",
    accessorKey: "orderType",
    enableSorting: false,
    cell: (info) => {
      const v = info.getValue() as string;

      return (
        <span
          className={`whitespace-nowrap rounded px-2 py-0.5 text-xs ${typeColor(
            v
          )}`}
        >
          {dash(v)}
        </span>
      );
    },
  },

  {
    header: "WARRANTY",
    accessorKey: "orderWarranty",
    cell: (info) => dash(info.getValue()),
  },

  {
    header: "SERVICE TYPE",
    accessorKey: "serviceType",
    enableSorting: false,
    cell: (info) => dash(info.getValue()),
  },

  {
    header: "PRODUCT TYPE",
    accessorKey: "productType",
    enableSorting: false,
    cell: (info) => dash(info.getValue()),
  },

  {
    header: "SERVICE CATEGORY",
    accessorKey: "serviceCategory",
    enableSorting: false,
    cell: (info) => dash(info.getValue()),
  },

  {
    header: "COUNTRY",
    accessorKey: "countryName",
    enableSorting: false,
    cell: (info) => (
      <span className=" whitespace-nowrap">{dash(info.getValue())}</span>
    ),
  },

  {
    header: "STATE",
    accessorKey: "stateName",
    enableSorting: false,
    cell: (info) => dash(info.getValue()),
  },

  {
    header: "CITY",
    accessorKey: "cityName",
    enableSorting: false,
    cell: (info) => dash(info.getValue()),
  },

  {
    header: "POSTAL CODE",
    id: "customerPostalCode",
    accessorFn: (row) => row.customerPostalCode?.zipCode,
    cell: (info) => (
      <span className="font-mono">{dash(info.getValue())}</span>
    ),
  },

  {
    header: "PARTNER NAME",
    id: "partnerAssigned",
    accessorFn: (row) => row.partnerAssigned?.name,
    cell: (info) => (
      <span className=" whitespace-nowrap">{dash(info.getValue())}</span>
    ),
  },

  {
    header: "HUB NAME",
    id: "partnerHubAssigned",
    accessorFn: (row) => row.partnerHubAssigned,
    cell: (info) => (
      <span className="font-mono whitespace-nowrap">{dash(info.getValue())}</span>
    ),
  },

  {
    header: "PROFILE USED",
    id: "profileUsed",
    enableSorting: false,
    accessorFn: (row) => row.profileUsed,
   
    cell: (info) =>( <span className="font-mono whitespace-nowrap">{dash(info.getValue())}</span>),
  },

  {
    header: "ERROR STATUS",
    accessorKey: "errorStatus",
    cell: (info) => {
      const v = info.getValue() as string | null;

      if (!v) {
        return <span className="text-green-700">-</span>;
      }

      return (
        <span className="rounded bg-red-50 px-2 py-0.5 text-xs text-red-700">
          {v}
        </span>
      );
    },
  },

  {
    header: "ERROR MESSAGE",
    accessorKey: "errorMessage",

    // Helps TanStack/table implementations that use column size.
    size: 350,
    minSize: 300,

    cell: (info) => (
      <ErrorMessageCell value={info.getValue() as string | null} />
    ),
  },
];

