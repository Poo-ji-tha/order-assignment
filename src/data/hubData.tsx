/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  hubData.tsx file - row shape, table columns and form fields for hubs
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * hubData — Hub table column defs + dynamic form config.
 *
 * Defines the Hub row type, the TanStack column definitions for the hub grid
 * (partner, name, address, capacity, status), and getHubFormConfig() which
 * builds the Add/Edit Hub form fields from the available partner options.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/* ================= TYPES ================= */

/** One row of the Hub table, as the backend sends it. */
export type Hub = {
  id: number;
  name: string; // hub name / code
  address: string; // street address of the hub
  postalCode: string; // where the hub itself sits
  minCapacity: number; // fewest orders it will take
  maxCapacity: number; // most orders it will take
  active: boolean; // whether the hub is switched on
  partner?: { id: number; name: string }; // the 3PL partner that owns it
};

/* ================= COLUMNS ================= */

/** Columns of the Hub table. */
export const hubColumns: ColumnDef<Hub>[] = [
  {
    header: "3PL PARTNER",
    // The partner name is nested one level down, so read it with a function.
    accessorFn: (row) => row.partner?.name,
    enableSorting: false, // the backend cannot sort on the nested field
    cell: (info) => {
      const v = info.getValue() as string | undefined;
      return v ? <strong>{v}</strong> : "-"; // dash when there is no partner
    },
  },
  {
    header: "HUB NAME",
    accessorKey: "name",
    enableSorting: true,
    cell: (info) => (
      // Monospace keeps hub codes lined up down the column.
      <span className="font-mono text-xs">
        {info.getValue() as string}
      </span>
    ),
  },
  {
    header: "ADDRESS",
    accessorKey: "address",
    cell: (info) => {
      const v = info.getValue() as string;
      return (
        // Addresses are long, so cut them off and show the rest on hover.
        <span
          className="block max-w-[200px] truncate"
          title={v}
        >
          {v || "-"}
        </span>
      );
    },
  },
  {
    header: "POSTAL CODE",
    accessorKey: "postalCode",
    cell: (info) => (
      <span className="font-mono">{info.getValue() as string}</span>
    ),
  },

  {
    header: "STATUS",
    accessorKey: "active",
    enableSorting: true,
    cell: (info) => {
      const v = info.getValue() as boolean;
      return (
        // Green pill when active, red pill when not.
        <span
          className={
            v
              ? "px-2 py-0.5 text-xs rounded bg-green-100 text-green-700"
              : "px-2 py-0.5 text-xs rounded bg-red-50 text-red-600"
          }
        >
          {v ? "● Active" : "● Inactive"}
        </span>
      );
    },
  },
];

/* ================= DYNAMIC FORM CONFIG ================= */

/**
 * getHubFormConfig
 * ----------------
 * Builds the fields of the Add/Edit Hub popup. It is a function because the
 * partner dropdown options are loaded from the server at run time.
 *
 * @param partners options for the 3PL Partner dropdown.
 * @returns the field list that DynamicForm renders.
 */
export const getHubFormConfig = (
  partners: any[],
  isEdit = false,
): Field[] => [  {
    name: "partnerId",
    label: "3PL Partner",
    type: "select",
    options: partners,
    required: true,
    disabled: isEdit, //  ✅ DISABLE  PARTNER SELECT while editing a hub, because the partner cannot be changed once the hub is created.
  },
  {
    name: "name",
    label: "Hub Name",
    type: "text",
    required: true,
    max: 100, // database column limit
  },
  {
    name: "address",
    label: "Address",
    type: "text",
    required: true,
    max: 255,
  },
  {
    name: "postalCode",
    label: "Postal Code",
    type: "text",
    required: true,
    max: 10,
  },

  {
    // A tick box: on means the hub is active and can receive orders.
    name: "active",
    label: "Status",
    type: "checkbox",
  },
];
