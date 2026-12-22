/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  modelRegisteryData.tsx file - row shape, table columns and form fields for the module registry
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * modelRegisteryData — Module Registry table column defs + form config.
 *
 * Defines the modelRegistry row type, color maps for technology/HTTP-method
 * badges, the TanStack column definitions for the registry grid, and
 * getModelRegistryFormConfig() for the Add/Edit module form (plus a
 * back-compat empty-options default export).
 */
import type { Field as FormField } from "../components/form/form";
import type { ColumnDef } from "@tanstack/react-table";

/* ================= TYPES =================
 * Shape returned by /parametermodel/showdata/:pageNo/:pageSize
 */
export type modelRegistry = {
  id: number;
  moduleName: string; // free-text display name for THIS module instance
  parameterDefinitionId: number;
  parameterDefinitionName?: string; // read-only, from linked definition
  parameterName?: string; // legacy alias kept for back-compat with older responses
  modelHttpType: string; // GET | POST
  moduleUrl: string;
  requestBodyTemplate: string | null;
  responseBodyTemplate: string | null;
  technology: string; // REST | INTERNAL | PYTHON_LAMBDA | ...
  responseExtractPath: string | null;
  usedBy: number;
};

export type Field = FormField & {
  placeholder?: string;
};

/**
 * Badge colours for the "Technology" column, so each technology is instantly
 * recognisable in the table. Anything not listed falls back to plain text.
 */
const techColors: Record<string, { bg: string; text: string }> = {
  "Spring Boot": { bg: "#E6F7FF", text: "#0050B3" },
  "AWS Lambda":  { bg: "#FFE4E1", text: "#A8071A" },
  REST:          { bg: "#E6FFF6", text: "#08979C" },
  GraphQL:       { bg: "#FFF0F6", text: "#C41D7F" },
  python:        { bg: "#E6FFE6", text: "#237804" },
  aws:           { bg: "#FFF5CC", text: "#AD6800" },
};

/**
 * Badge colours for the "HTTP Method" column - blue for reads, green for
 * creates, amber for updates and red for deletes.
 */
const httpColors: Record<string, { bg: string; text: string }> = {
  GET:    { bg: "#E6F4FF", text: "#1D4ED8" },
  POST:   { bg: "#E6FFE6", text: "#15803D" },
  PUT:    { bg: "#FFF5CC", text: "#AD6800" },
  DELETE: { bg: "#FFE4E1", text: "#B91C1C" },
};

/* ================= COLUMNS ================= */
export const modelRegistryColumns: ColumnDef<modelRegistry>[] = [
  {
    header: "MODULE NAME",
    accessorKey: "name",
    meta: { label: "Module Name" },
    enableSorting: true,
    cell: (info) => <strong>{(info.getValue() as string) || "-"}</strong>,
  },
  {
    header: "PARAMETER",
    accessorFn: (r) => r.parameterDefinitionName || r.parameterName,
    id: "parameterDefinitionName",
    meta: { label: "Parameter" },
    enableSorting: false,
    cell: (info) => (
      <span className="text-gray-700">
        {(info.getValue() as string) || "-"}
      </span>
    ),
  },
  {
    header: "TECHNOLOGY",
    accessorKey: "technology",
    meta: { label: "Technology" },
    enableSorting: true,
    cell: ({ getValue }) => {
      const value = (getValue() as string) || "-";
      const c = techColors[value] || { bg: "#F0F0F0", text: "#374151" };
      return (
        <span
          style={{
            backgroundColor: c.bg,
            color: c.text,
            padding: "2px 10px",
            borderRadius: "9999px",
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          {value}
        </span>
      );
    },
  },
  {
    header: "HTTP METHOD",
    accessorKey: "modelHttpType",
    meta: { label: "HTTP Method" },
    enableSorting: false,
    cell: ({ getValue }) => {
      const value = (getValue() as string) || "-";
      const c = httpColors[value] || { bg: "#F0F0F0", text: "#374151" };
      return (
        <span
          style={{
            backgroundColor: c.bg,
            color: c.text,
            padding: "2px 8px",
            borderRadius: 4,
            fontFamily: "Courier New, monospace",
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          {value}
        </span>
      );
    },
  },
  {
    header: "BASE URL",
    accessorKey: "moduleUrl",
    meta: { label: "Base URL" },
    enableSorting: false,
    cell: (info) => {
      const v = (info.getValue() as string) || "-";
      return (
        <span
          className="font-mono text-xs block max-w-[280px] truncate"
          title={v}
        >
          {v}
        </span>
      );
    },
  },
  {
    header: "REQUEST BODY",
    accessorKey: "requestBodyTemplate",
    meta: { label: "Request Body" },
    enableSorting: false,
    cell: (info) => {
      const v = info.getValue() as string | null;
      if (!v) return "-";
      return (
        <span
          className="font-mono text-xs block max-w-[220px] truncate text-gray-600"
          title={v}
        >
          {v}
        </span>
      );
    },
  },
  {
    header: "RESPONSE PATH",
    accessorKey: "responseExtractPath",
    meta: { label: "Response Path" },
    enableSorting: false,
    cell: (info) => {
      const v = info.getValue() as string | null;
      return v ? (
        <span className="font-mono text-xs">{v}</span>
      ) : (
        "-"
      );
    },
  },
  {
    header: "USED BY",
    accessorKey: "usedBy",
    meta: { label: "Used By" },
    enableSorting: true,
    cell: (info) => {
      const v = info.getValue() as number;
      return (
        <span className="px-2 py-0.5 text-xs rounded bg-blue-50 text-blue-700">
          {v ?? 0}
        </span>
      );
    },
  },
];

/* ================= FORM CONFIG =================
 * Save payload (per existing /parametermodel/save contract):
 *   { id?, parameterDefinitionId, modelHttpType, moduleUrl, technology,
 *     requestBodyTemplate, responseBodyTemplate, responseExtractPath }
 *
 * Pass `parameters` from the page (loaded from the parameter-definitions API).
 *
 * @param parameters options for the Parameter dropdown. Defaults to an empty
 *                   list so the form can be built before the data arrives.
 * @returns the field list that DynamicForm renders.
 */
export const getModelRegistryFormConfig = (
  parameters: { label: string; value: number }[] = [],
): Field[] => [
  {
    name: "parameterDefinitionId",
    label: "Parameter",
    type: "select",
    required: true,
    options: parameters,
  },
  {
    name: "name",
    label: "Module Name",
    type: "text",
    required: true,
    placeholder: "e.g. Distance — USA region",
  },
  {
    name: "technology",
    label: "Technology",
    type: "select",
    required: true,
    options: [
      { label: "Spring Boot", value: "Spring Boot" },
      { label: "AWS Lambda", value: "AWS Lambda" },
      { label: "REST", value: "REST" },
      { label: "GraphQL", value: "GraphQL" },
    ],
  },
  {
    name: "modelHttpType",
    label: "HTTP Method",
    type: "select",
    required: true,
    options: [
      { label: "GET", value: "GET" },
      { label: "POST", value: "POST" },
      { label: "PUT", value: "PUT" },
      { label: "DELETE", value: "DELETE" },
    ],
  },
  {
    name: "moduleUrl",
    label: "Base URL",
    type: "text",
    required: true,
    placeholder: "https://example.com/api",
  },
  {
    name: "requestBodyTemplate",
    label: "Request Body Template",
    type: "textarea",
    placeholder: '{ "key": "value" }',
  },
  {
    name: "responseBodyTemplate",
    label: "Response Body Template",
    type: "textarea",
    placeholder: '{ "status": "success" }',
  },
  {
    name: "responseExtractPath",
    label: "Response Extract Path",
    type: "text",
    placeholder: "data.result.value",
  },
];

// Back-compat: empty-options default export.
export const modelRegistryFormConfig: Field[] = getModelRegistryFormConfig();
