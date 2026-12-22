/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  stateData.tsx file - row shape, table columns and form fields for states
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * stateData — State table columns + Add/Edit form config.
 *
 * Keeps the look of the State screen (which columns the table shows and which
 * inputs the form has) out of the page component.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/** One row of the State table, as the backend sends it. */
export type State = {
  id: number;
  countryId: number; // link to the parent country
  countryName: string; // parent country name, shown for context
  name: string; // the state name itself
  code: string; // short state code
};

/**
 * Columns of the State table. Country is read-only context, so sorting is
 * switched off for it.
 */
export const stateColumns: ColumnDef<State>[] = [
  {
    header: "COUNTRY",
    accessorKey: "countryName",
    enableSorting: false,
  },
  {
    header: "STATE",
    accessorKey: "name",
    enableSorting: false,
  },
  {
    header: "STATE CODE",
    accessorKey: "code",
  },
];

/**
 * getStateFormConfig
 * ------------------
 * Builds the fields of the Add/Edit State popup. It is a function because the
 * Country dropdown options are loaded from the server at run time.
 *
 * @param countries options for the Country dropdown.
 * @returns the field list that DynamicForm renders.
 */
export const getStateFormConfig = (countries: any[]): Field[] => [
  {
    name: "countryId",
    label: "Country",
    type: "select",
    options: countries,
    required: true,
  },
  {
    name: "name",
    label: "State",
    type: "text",
    required: true,
    max: 255, // database column limit
  },
  {
    name: "code",
    label: "State Code",
    type: "text",
    required: true,
    max: 255,
  },
];