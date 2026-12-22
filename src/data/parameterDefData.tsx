/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  parameterDefData.tsx file - row shape, table columns and form fields for parameter definitions
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * parameterDefData — Parameter Definition table column defs + form config.
 *
 * Defines the parameterDef row type, a small inline-style parser helper, the
 * TanStack column definitions for the parameter-definitions grid (data type /
 * filter / direction badges), and the static Add/Edit form config.
 */
import type { Field } from "../components/form/form";
import type { ColumnDef } from "@tanstack/react-table";
/**
 * parseStyle
 * ----------
 * Turns a CSS string such as "color: red; font-weight: 600" into the object
 * form React's `style` prop expects.
 *
 * @param styleString semicolon-separated CSS declarations.
 * @returns an object of { property: value } pairs.
 */
function parseStyle(styleString: string) {
  return Object.fromEntries(
    // Split into declarations, then each declaration into name and value.
    styleString.split(";").map((s) => {
      const [key, value] = s.split(":");
      return [key.trim(), value.trim()];
    }),
  );
}

/* ================= TYPES ================= */

/** One row of the Parameter Definitions table, as the backend sends it. */
export type parameterDef = {
  id: number;
  name: string; // parameter name used in profiles
  dataType: string; // the kind of value it holds
  useAsFilter: boolean; // whether it can narrow the candidate hubs
  direction: string; // whether a higher or lower score is better
  description: string; // free-text explanation for operators
  usedIn: number; // how many profiles reference it

  //   active: boolean;
};

/* ================= COLUMNS ================= */

/** Columns of the Parameter Definitions table. */
export const parameterDefColumns: ColumnDef<parameterDef>[] = [
  {
    header: "PARAMETER NAME",
    accessorKey: "name",
    meta: { label: "Name" },
    enableSorting: true,
    cell: (info) => {
      const value = info.getValue() as string;
      return <strong>{value}</strong>;
    },
  },

  /* ✅ DATA TYPE (FIXED) */
  {
    header: "DATA TYPE",
    accessorKey: "dataType",
    meta: { label: "Data Type" },
    enableSorting: true,
    cell: (info) => {
      const raw = info.getValue() as string | null;

      if (!raw) return "-";

      const value = raw.toLowerCase();

      const styleMap: Record<string, string> = {
        string: "background:#dcfce7;color:#16a34a",
        number: "background:#dbeafe;color:#2563eb",
        boolean: "background:#fef3c7;color:#d97706",
        float: "background:#f3e8ff;color:#9333ea",
        text: "background:#cffafe;color:#0891b2",
      };

      return (
        <span
          style={{
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: 500,
            ...parseStyle(styleMap[value]),
          }}
        >
          {value}
        </span>
      );
    },
  },

  /* ✅ USE AS FILTER (FIXED NULL + BOOLEAN) */
  {
    header: "USE AS FILTER",
    accessorKey: "useAsFilter",
    meta: { label: "Use as Filter" },
    enableSorting: false,
    cell: (info) => {
      const value = info.getValue() as boolean | null;

      if (value === null) return "-";

      return (
        <span
          style={{
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: 500,
            background: value ? "#dcfce7" : "#fee2e2",
            color: value ? "#16a34a" : "#dc2626",
          }}
        >
          {value ? "Yes" : "No"}
        </span>
      );
    },
  },

  /* ✅ DIRECTION (FIXED NULL + STRING) */
  {
    header: "DIRECTION",
    accessorKey: "direction",
    meta: { label: "Direction" },
    enableSorting: false,
    cell: (info) => {
      const value = info.getValue() as string | null;

      if (!value) return "-";

      return (
        <span
          style={{
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: 500,
            background: "#dbeafe",
            color: "#2563eb",
          }}
        >
          {value}
        </span>
      );
    },
  },

  /* ✅ DESCRIPTION */
  {
    header: "DESCRIPTION",
    accessorKey: "description",
    meta: { label: "Description" },
    enableSorting: false,
    cell: (info) => {
      const value = info.getValue() as string;

      return value || "-";
    },
  },
];
export const ParameterDefFormConfig: Field[] = [
  {
    name: "name",
    label: "Parameter Name",
    type: "text",
    required: true,
    max: 100,
  },
  {
    name: "dataType",
    label: "Data Type",
    type: "select",
    required: true,
    options: [
      { label: "String", value: "string" },
      { label: "Number", value: "number" },
      { label: "Boolean", value: "boolean" },
      { label: "Float", value: "float" },
    ],
  },
  {
    name: "useAsFilter",
    label: "Use as Filter",
    type: "checkbox",
  },
  {
    name: "direction",
    label: "Direction",
    type: "select",
    options: [
      { label: "Minimum", value: "minimum" },
      { label: "Maximum", value: "maximum" },
    ],
    showWhen: (values) => !values.useAsFilter,
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    max: 255,
  },
  
];
