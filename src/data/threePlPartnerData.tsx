/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  threePlPartnerData.tsx file - row shape, table columns and form fields for 3PL partners
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * threePlPartnerData — 3PL Partner table column defs + dynamic form config.
 *
 * Defines the partner row type, the TanStack column definitions for the 3PL
 * partners grid (name, type, status), and getThreePlPartnerFormConfig() which
 * builds the Add/Edit partner form fields.
 */
import type { ColumnDef } from "@tanstack/react-table";

/* ================= TYPES ================= */

/** One row of the 3PL Partners table, as the backend sends it. */
export type partner = {
  id: number;
  name: string; // company name
  partnerType: string; // SP, LMH or DC - see the form options below
  active: boolean; // whether the partner may receive orders
};

/* ================= COLUMNS ================= */

/** Columns of the 3PL Partners table; all three may be sorted by the server. */
export const threePlPartnerColumns: ColumnDef<partner>[] = [
  {
    header: "Name",
    accessorKey: "name",
    enableSorting: true,
    cell: (info) => {
      const value = info.getValue() as string;
      return <strong>{value}</strong>; // the name is the row's identity
    },
  },
  {
    header: "Partner Type",
    accessorKey: "partnerType",
    enableSorting: true,
  },
  {
    header: "Status",
    accessorKey: "active",
    enableSorting: true,
    cell: (info) => {
      const value = info.getValue() as boolean;
      return (
        // Green pill when active, red pill when not.
        <span
          className={
            value
              ? "px-2 py-0.5 text-xs rounded bg-green-100 text-green-700"
              : "px-2 py-0.5 text-xs rounded bg-red-100 text-red-700"
          }
        >
          {value ? "● Active" : "● Inactive"}
        </span>
      );
    },
  },
];

/* ================= DYNAMIC FORM CONFIG ================= */

/**
 * getThreePlPartnerFormConfig
 * ---------------------------
 * Builds the fields of the Add/Edit 3PL Partner popup. It is written as a
 * function to match the other data modules, even though none of its options
 * come from the server.
 *
 * @returns the field list that DynamicForm renders.
 */
export const getThreePlPartnerFormConfig = () => {
  return [
    {
      name: "name",
      label: "Name",
      type: "text",
      max:100, // database column limit
      required: true,
    },
    {
      name: "partnerType",
      label: "Partner Type",
      type: "select",
      // Fixed business categories, so the choices are listed here directly.
      options: [
        { label: "SP", value: "SP" }, // Service Provider
        { label: "LMH", value: "LMH" }, // Last Mile Hub
        { label: "DC", value: "DC" }, // Distribution Centre
      ],
      required: true,
    },
    {
      // A tick box: on means the partner is active and can receive orders.
      name: "active",
      label: "Status",
      type: "checkbox",
    },
  ];
};
