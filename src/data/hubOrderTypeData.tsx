/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  hubOrderTypeData.tsx file - row shape and table columns for hub / order type mappings
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * hubOrderTypeData — Hub x Order Type mapping table column defs.
 *
 * Defines the mapping row type and the TanStack column definitions for the
 * Hub Order Type screen: which hub of which partner handles which order type,
 * with the capacity limits and on/off status for that combination. The rows
 * themselves are edited in the bulk update popup, so there is no form config
 * in this file.
 */
import type { ColumnDef } from "@tanstack/react-table";

/* ================= TYPES ================= */

/** One hub / order-type mapping row, as the backend sends it. */
export type Hub = {
  id: number; // id of the mapping row itself

  hubId: number; // which hub
  hubName: string;

  partnerId: number; // which 3PL partner owns that hub
  partnerName: string;

  partnerOrderMappingId: number; // link to the partner/order-type mapping

  orderTypeId: number; // which order type this hub handles
  orderTypeName: string;

  minCapacity: number; // fewest orders this hub will take
  maxCapacity: number; // most orders this hub will take

  active: boolean; // whether this combination is switched on
};

/* ================= COLUMNS ================= */

/** Columns of the Hub Order Type table. */
export const hubOrderTypeColumns: ColumnDef<Hub>[] = [
  {
    header: "3PL PARTNER",
    // The name is nested on the row, so read it with a function.
    accessorFn: (row) => row.partnerName,
    cell: (info) => {
      const v = info.getValue() as string | undefined;
      return v ? <strong>{v}</strong> : "-"; // dash when the name is missing
    },
  },
  {
    header: "HUB NAME",
    accessorKey: "hubName",
    enableSorting: true,
    cell: (info) => (
      // Monospace keeps hub codes lined up down the column.
      <span className="font-mono text-xs">
        {info.getValue() as string}
      </span>
    ),
  },
  {
    header: "ORDER TYPE NAME",
    accessorKey: "orderTypeName",
    cell: (info) => {
      const v = info.getValue() as string;
      return (
        // Long names are cut off; the full text shows in the hover tooltip.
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
    header: "MIN CAPACITY",
    accessorKey: "minCapacity",
    cell: (info) => (
      <span className="font-mono">{(info.getValue() as number) ?? "-"}</span>
    ),
  },
  {
    header: "MAX CAPACITY",
    accessorKey: "maxCapacity",
    cell: (info) => (
      <span className="font-mono">{(info.getValue() as number) ?? "-"}</span>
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
