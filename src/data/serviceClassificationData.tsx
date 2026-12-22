/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceClassificationData.tsx file - row shape, table columns and form fields for service classifications
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceClassificationData — Service Classification table columns + Add/Edit form config.
 *
 * Keeps the look of the Service Classification screen (which columns the table
 * shows and which inputs the form has) out of the page component.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/** One row of the Service Classification table, as the backend sends it. */
export type ServiceClassification = {
  id: number;
  orderType: any; // the order type, as the backend nests it (see accessor below)
  classificationName: string;
  active: boolean;
};

/** What the form sends back on save; id is absent when adding a new classification. */
export type ServiceClassificationPayload = {
  id?: number | null;
  orderType: { id: number };
  classificationName: string;
  active: boolean;
};

/**
 * Columns of the Service Classification table. The order type may arrive as an
 * object, so it is read with an accessor function rather than a plain key.
 */
export const serviceClassificationColumns: ColumnDef<ServiceClassification>[] = [
  {
    id: "orderType",
    header: "ORDER TYPE",
    accessorFn: (row) =>
      typeof row.orderType === "string"
        ? row.orderType
        : row.orderType?.orderType ?? row.orderType?.name ?? "",
  },
  {
    id: "classificationName",
    header: "CLASSIFICATION NAME",
    accessorKey: "classificationName",
    enableSorting: false,
  },
  {
    id: "active",
    header: "ACTIVE",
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

/**
 * Builds the fields of the Add/Edit Service Classification popup.
 *
 * @param orderTypes options for the Order Type dropdown, loaded by the page.
 * @param isEdit     true when editing an existing classification; the order type is then read-only.
 * @returns the field list for DynamicFormModal.
 */
export const getServiceClassificationFormConfig = (
  orderTypes: { label: string; value: number }[],
  isEdit = false,
): Field[] => [
  {
    name: "orderTypeId",
    label: "Order Type",
    type: "select",
    options: orderTypes,
    required: true,
    disabled: isEdit,
  },
  {
    name: "classificationName",
    label: "Classification Name",
    type: "text",
    required: true,
    max: 100, // database column limit
  },
  {
    name: "active",
    label: "Status",
    type: "checkbox",
  },
];
