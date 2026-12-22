/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceCategoryData.tsx file - table columns and form fields for service categories
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceCategoryData — Service Category form config + table column defs.
 *
 * Provides getServiceCategoryFormConfig() which builds the cascading Add/Edit
 * form (partner → order type → category → priority, with a hidden mapping
 * field), and the TanStack column definitions for the service-category grid.
 */
import type { ColumnDef } from "@tanstack/react-table";

// ColumnDef + a custom `name` field used for sorting (instead of header text)
export type ColumnDefWithName<T> = ColumnDef<T> & { name: string };

/* ================= TYPES ================= */

/**
 * getServiceCategoryFormConfig
 * ----------------------------
 * Builds the fields of the Add/Edit Service Category popup.
 *
 * The first two fields cascade: a partner must be chosen before the order-type
 * dropdown becomes usable, and choosing an order type looks up the mapping row
 * that links the two. That mapping id is what actually gets saved, so it is
 * kept in the hidden field at the end.
 *
 * @param partners          options for the 3PL Partner dropdown.
 * @param orderTypes        options for the Order Type dropdown.
 * @param onPartnerChange   called with the new partner id so the page can
 *                          reload the order-type list.
 * @param onOrderTypeChange called with the new order-type id so the page can
 *                          fetch the partner/order mapping.
 * @param formData          the values currently in the form, used to grey out
 *                          fields whose parent has not been chosen yet.
 * @param serviceCategories options for the Service Category dropdown.
 * @param priorityOptions   the priority numbers that may be picked.
 * @param isEdit            true when editing; the priority then becomes a
 *                          read-only number instead of a dropdown.
 * @returns the field list that DynamicForm renders.
 */
export const getServiceCategoryFormConfig = (
  partners: any[],
  orderTypes: any[],
  onPartnerChange: (id: number) => void,
  onOrderTypeChange: (orderId: number, form: any) => void,
  formData: any,
  serviceCategories: { label: string; value: string }[] = [],
  priorityOptions: { label: string; value: number }[] = [],
  isEdit = false,
) => {
  return [
    {
      name: "partnerId",
      label: "3PL Partner",
      type: "select",
      options: partners,
      required: true,
      onChange: onPartnerChange,
    },
    {
      name: "orderId",
      label: "Order Type",
      type: "select",
      options: orderTypes,
      required: true,
      disabled: !formData?.partnerId, // ✅ DISABLE UNTIL PARTNER SELECTED
      onChange: onOrderTypeChange, // ✅ mapping API trigger
    },
    {
      name: "categoryTypeId",
      label: "Service Category",
      type: "select",
      options: serviceCategories,
      required: true,
    },
    {
      name: "generalPriority",
      label: "General Priority",
      type: isEdit ? "number" : "select",
      options: priorityOptions,
      required: true,
      disabled: isEdit,
    },
    {
      name: "active",
      label: "Status",
      type: "checkbox",
    },

    // ✅ HIDDEN FIELD
    // Filled in by onOrderTypeChange; this mapping id is what the save call
    // actually stores, so it travels with the form but is never shown.
    {
      name: "partnerOrderMapping",
      type: "hidden",
    },
  ];
};

/* ================= COLUMNS ================= */

/**
 * Columns of the Service Category table. The partner and order type live
 * inside the nested partnerOrderMapping object, so they are read with
 * accessor functions rather than a plain key.
 */
export const serviceCategoryColumns: ColumnDefWithName<any>[] = [
  {
    name: "partnerName",
    header: "3PL PARTNER",
    accessorFn: (row) => row.partnerOrderMapping?.partner?.name,
    cell: (info) => {
      const value = info.getValue() as string | null;
      return value ? <span className="font-semibold">{value}</span> : "-";
    },
  },
  {
    name: "orderType",
    header: "ORDER TYPE",
    accessorFn: (row) => row.partnerOrderMapping?.sfdcOrder?.orderType,
  },
  {
    name: "categoryName",
    header: "SERVICE CATEGORY",
    accessorFn: (row) => row.categoryType.name,
  },
  {
    name: "generalPriority",
    header: "GENERAL PRIORITY",
    accessorFn: (row) => row.generalPriority,
  },
  {
    name: "active",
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

/** Columns of the Category Type table (a separate screen in Master Data). */
export const categoryTypeColumns: ColumnDefWithName<any>[] = [
  {
    name: "orderType",
    header: "ORDER TYPE",
    accessorFn: (row) => row.orderType.orderType,
  },
  {
    name: "name",
    header: "TYPE NAME",
    accessorFn: (row) => row.name,
  },
  {
    name: "active",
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

/**
 * getCategoryTypeFormConfig
 * -------------------------
 * Builds the fields of the Add/Edit Category Type popup.
 *
 * @param orderTypes options for the Order Type dropdown, loaded by the page.
 * @returns the field list that DynamicForm renders.
 */
export const getCategoryTypeFormConfig = (
  orderTypes: { label: string; value: number }[],
  isEdit = false,
) => [
  {
    name: "orderType",
    label: "Order Type",
    type: "select",
    options: orderTypes,
    required: true,
     disabled: isEdit,
  },
  {
    name: "name",
    label: "Category Type Name",
    type: "text",
    required: true,
  },
  {
    name: "active",
    label: "Status",
    type: "checkbox",
  },
  {
    name: "partnerOrderMapping",
    type: "hidden",
    label: "",
  },
];