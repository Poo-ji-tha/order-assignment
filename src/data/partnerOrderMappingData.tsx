/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  partnerOrderMappingData.tsx file - row shape, table columns and form fields for partner / order type mappings
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * partnerOrderMappingData — Partner↔Order mapping table column defs + form config.
 *
 * Defines the Mapping row type, the TanStack column definitions for the 3PL
 * order-mapping grid (order type, partner, status), and getMappingFormConfig()
 * which builds the Add/Edit form with independent partner and order-type
 * dropdowns.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/* ================= TYPES ================= */

/** One partner-to-order-type link, as the backend sends it. */
export type Mapping = {
  id: number;
  partner: { id: number; name: string; active?: boolean }; // who can handle it
  sfdcOrder: { id: number; orderType: string }; // what they can handle
  active?: boolean; // whether the link is switched on
};

/* ================= COLUMNS ================= */

/**
 * Columns of the 3PL Order Mapping table. Both the order type and the partner
 * are nested objects, so they are read with accessor functions.
 */
export const mappingColumns: ColumnDef<Mapping>[] = [
  {
    header: "ORDER TYPE",
    accessorFn: (row) => row.sfdcOrder?.orderType,
    cell: (info) => (
      <span className="px-2 py-0.5 text-xs rounded bg-blue-50 text-blue-700">
        {(info.getValue() as string) || "-"}
      </span>
    ),
  },
  {
    header: "3PL PARTNER",
    accessorFn: (row) => row.partner?.name,
    cell: (info) => <strong>{(info.getValue() as string) || "-"}</strong>,
  },
  {
    header: "STATUS",
    accessorFn: (row) => row.active,
    cell: (info) => {
      const active = info.getValue() as boolean;

      if (active === undefined || active === null) return "-";

      return (
        <span
          className={
            active
              ? "px-2 py-0.5 text-xs rounded bg-green-100 text-green-700"
              : "px-2 py-0.5 text-xs rounded bg-red-100 text-red-700"
          }
        >
          ● {active ? "Active" : "Inactive"}
        </span>
      );
    },
  },
];

/* ================= FORM CONFIG ================= */
/**
 * getMappingFormConfig
 * --------------------
 * Builds the fields of the Add/Edit 3PL Order Mapping popup.
 *
 * Partner and Order Type are independent dropdowns — both populated from
 * /map/list (PartnerList + OrderTypeList). Order Type is NOT filtered by
 * the selected partner.
 *
 * @param partners   options for the 3PL Partner dropdown.
 * @param orderTypes options for the Order Type dropdown.
 * @returns the field list that DynamicForm renders.
 */
export const getMappingFormConfig = (
  partners: any[],
  orderTypes: any[],
): Field[] => [
  {
    name: "partnerId",
    label: "3PL Partner",
    type: "select",
    options: partners,
    required: true,
  },
  {
    name: "orderTypeId",
    label: "Order Type",
    type: "select",
    options: orderTypes,
    required: true,
  },
  {
    name: "active",
    label: "Status",
    type: "checkbox",
  },
];
