/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceTypeData.tsx file - row shape, table columns and form fields for service types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceTypeData — Service Type table column defs + form config.
 *
 * Defines the ServiceType row type, the TanStack column definitions for the
 * service-type grid, and getServiceTypeFormConfig() which builds the Add/Edit
 * form from product-type / order-type / service-category lookups (plus a
 * back-compat empty-options default export).
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/* ================= TYPES ================= */

/** One row of the Service Type table, as the backend sends it. */
export type ServiceType = {
  id: number;
  serviceType: string; // the service type name
  productType: string; // which product it applies to
  orderType: string; // which order type it applies to
  serviceCategory: string; // which category it falls under
  active: boolean; // whether it is switched on
};

/* ================= COLUMNS ================= */

/** Columns of the Service Type table. */
export const serviceTypeColumns: ColumnDef<ServiceType>[] = [
  {
    header: "PRODUCT TYPE",
    accessorKey: "productType",
    enableSorting: true,
    cell: (info) => (info.getValue() as string) || "-",
  },
  {
    header: "ORDER TYPE",
    accessorKey: "orderType",
    enableSorting: true,
    cell: (info) => {
      const v = info.getValue() as string | undefined;
      return v ? (
        <span className="px-2 py-0.5 text-xs rounded bg-blue-100 text-blue-700">
          {v}
        </span>
      ) : (
        "-"
      );
    },
  },
  {
    header: "SERVICE TYPE",
    accessorKey: "serviceType",
    enableSorting: true,
    cell: (info) => <strong>{(info.getValue() as string) || "-"}</strong>,
  },
  {
    header: "SERVICE CATEGORY",
    accessorKey: "serviceCategory",
    enableSorting: true,
    cell: (info) => (info.getValue() as string) || "-",
  },
  {
    header: "STATUS",
    accessorKey: "active",
    enableSorting: true,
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

/* ================= FORM CONFIG =================
 * Payload sent to /servicetype/save:
 *   { orderType, serviceType, serviceCategory, productType, active }
 *
 * All three dropdowns are sourced from /servicetype/list:
 *   - productTypeList     → string[]
 *   - serviceCategoryList → string[]
 *   - orderTypeList       → { id, orderType, active, ... }[]
 *
 * The backend stores all of them as plain strings on the service-type record,
 * so each option's value is the string itself (not the order-type id).
 */
export type ServiceTypeFormLookups = {
  productTypes: { label: string; value: string }[];
  orderTypes: { label: string; value: string }[];
  serviceCategories: { label: string; value: string }[];
};

/**
 * getServiceTypeFormConfig
 * ------------------------
 * Builds the fields of the Add/Edit Service Type popup.
 *
 * @param lookups the three dropdown lists (product types, order types and
 *                service categories). Defaults to empty lists so the form can
 *                be built before the data has arrived.
 * @returns the field list that DynamicForm renders.
 */
export const getServiceTypeFormConfig = (
  lookups: ServiceTypeFormLookups = {
    productTypes: [],
    orderTypes: [],
    serviceCategories: [],
  },
): Field[] => [
  {
    name: "productType",
    label: "Product Type",
    type: "select",
    required: true,
    options: lookups.productTypes,
  },
  {
    name: "orderType",
    label: "Order Type",
    type: "select",
    required: true,
    options: lookups.orderTypes,
  },
  {
    name: "serviceType",
    label: "Service Type",
    type: "text",
    required: true,
    max: 255,
  },
  {
    name: "serviceCategory",
    label: "Service Category",
    type: "select",
    required: true,
    options: lookups.serviceCategories,
  },
  {
    name: "active",
    label: "Status",
    type: "checkbox",
  },
];

// Back-compat default export — empty options so old callers compile.
export const ServiceTypeFormConfig: Field[] = getServiceTypeFormConfig();
