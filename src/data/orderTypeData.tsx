/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  orderTypeData.tsx file - row shape, table columns and form fields for order types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * orderTypeData — Order Type table column defs + form config.
 *
 * Defines the OrderType row type, the TanStack column definitions for the
 * order-types grid (with colored profile-count and status badges), and the
 * static Add/Edit Order Type form config.
 */
import type { Field } from "../components/form/form";
import type { ColumnDef } from "@tanstack/react-table";

/* ================= TYPES ================= */

/** One row of the Order Types table, as the backend sends it. */
export type OrderType = {
  id: number;
  orderType: string; // the order type name, e.g. "Installation"
  sfdcCondition: string; // the Salesforce rule that identifies it
  description: string; // free-text explanation for operators
  profile: number; // how many algorithm profiles use it
  active: boolean; // whether it is switched on
};

/* ================= COLUMNS ================= */

/** Columns of the Order Types table. */
export const orderTypeColumns: ColumnDef<OrderType>[] = [
  {
    header: "ORDER TYPE",
    accessorKey: "orderType",
    meta: { label: "Order Type" },
    enableSorting: true,
    cell: (info) => {
      const value = info.getValue() as string;
      return <strong>{value}</strong>;
    },
  },
  {
    header: "SFDC CONDITION",
    accessorKey: "sfdcCondition",
    meta: { label: "SFDC Condition" },
    enableSorting: true,
  },
  /* ✅ PROFILES (COLORED BADGE) */
  {
    header: "PROFILES",
    accessorKey: "profile",
    meta: { label: "Profiles" },
    enableSorting: false,
    cell: (info) => {
      const value = info.getValue() as number;

      if (value === null || value === undefined) return "-";

      let style = "bg-gray-100 text-gray-500";

      if (value === 0) style = "bg-gray-100 text-gray-500";
      else if (value <= 2) style = "bg-green-100 text-green-600";
      else if (value <= 5) style = "bg-yellow-100 text-yellow-600";
      else style = "bg-red-100 text-red-600";

      return (
        <span className={`px-2 py-0.5 text-xs font-medium rounded-md ${style}`}>
          {value}
        </span>
      );
    },
  },

  /* ✅ STATUS (ACTIVE / INACTIVE) */
  {
    header: "STATUS",
    accessorKey: "active",
    meta: { label: "Status" },
    enableSorting: true,
    cell: (info) => {
      const value = info.getValue() as boolean | null;

      if (value === null) return "-";

      return (
        <span
          className={
            value
              ? "px-2 py-0.5 text-xs font-medium rounded-md !bg-green-100 !text-green-700"
              : "px-2 py-0.5 text-xs font-medium rounded-md !bg-red-100 !text-red-700"
          }
        >
          {value ? "Active" : "Inactive"}
        </span>
      );
    },
  },
];
/**
 * Fields of the Add/Edit Order Type popup. A plain constant, because none of
 * the fields depend on data loaded from the server.
 */
export const OrderTypeFormConfig: Field[] = [
  {
    name: "orderType",
    label: "Order Type",
    type: "text",
    required: true,
    max: 255,
  },
  {
    name: "sfdcCondition",
    label: "SFDC Condition",
    type: "text",
    required: true,
    max: 255,
  },

  {
    name: "active",
    label: "Status",
    type: "checkbox",
    // options: [
    //   { label: "Active", value: true },
    //   { label: "Inactive", value: false },
    // ],
  },
];
