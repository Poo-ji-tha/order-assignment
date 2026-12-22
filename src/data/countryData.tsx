/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  countryData.tsx file - row shape, table columns and form fields for countries
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * countryData — Country table columns + Add/Edit form config.
 *
 * Keeps the look of the Country screen (which columns the table shows and
 * which inputs the form has) out of the page component.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/** One row of the Country table, as the backend sends it. */
export type Country = {
  id: number;
  name: string; // e.g. "United States"
  code: string; // short ISO code, e.g. "US"
};

/** What the form sends back on save; id is absent when adding a new country. */
export type CountryPayload = {
  id?: number;
  name: string;
  code: string;
};

/** Columns of the Country table; both may be sorted by the server. */
export const countryColumns: ColumnDef<Country>[] = [
  {
    header: "COUNTRY",
    accessorKey: "name",
    enableSorting: true,
  },
  {
    header: "COUNTRY CODE",
    accessorKey: "code",
    enableSorting: true,
  },
];

/**
 * Fields of the Add/Edit Country popup. A plain constant, because neither
 * field depends on data loaded from the server.
 */
export const countryFormConfig: Field[] = [
  {
    name: "name",
    label: "Country",
    type: "text",
    required: true,
    max: 100, // database column limit
  },
  {
    name: "code",
    label: "Country Code",
    type: "text",
    required: true,
    max: 5, // ISO codes are short
  },
];