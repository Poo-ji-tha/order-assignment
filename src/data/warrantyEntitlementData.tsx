/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  warrantyEntitlementData.tsx file - row shape and table columns for warranty entitlements
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * warrantyEntitlementData — Warranty Entitlement table column defs.
 *
 * Defines the row type (from /restwarranty/warrantyentitlementdata) and the
 * TanStack column definitions for the warranty-entitlement grid. The Add/Edit
 * form lives in components/form/WarrantyEntitlementForm.
 */
import type { ColumnDef } from "@tanstack/react-table";

/** One partner-to-warranty-type link, as the backend sends it. */
export type WarrantyEntitlement = {
  id: number;
  partner: { id: number; name: string } | null; // who handles it
  warrantyEntitlementType: string | null; // which warranty type
  active: boolean; // whether the link is switched on
};

/**
 * Columns of the Warranty Entitlement table. The partner name is nested one
 * level down, so it is read with an accessor function.
 */
export const warrantyEntitlementColumns: ColumnDef<WarrantyEntitlement>[] = [
  {
    header: "3PL PARTNER",
    accessorFn: (row) => row.partner?.name,
    cell: (info) => {
      const value = info.getValue() as string | null;
      return value ? <span className="font-semibold">{value}</span> : "-";
    },
  },
  {
    header: "WARRANTY ENTITLEMENT",
    accessorKey: "warrantyEntitlementType",
    cell: (info) => (info.getValue() as string) || "-",
  },
  {
    header: "Status",
    accessorFn: (row) => row.active,
    cell: (info) => {
      const value = info.getValue() as boolean;
      return (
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
