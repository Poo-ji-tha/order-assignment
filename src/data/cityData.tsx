/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  cityData.tsx file - row shape, table columns and form fields for cities
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * cityData — City table columns + Add/Edit form config.
 *
 * Keeps the look of the City screen (which columns the table shows and which
 * inputs the form has) out of the page component, so the page only deals with
 * loading data and reacting to the user.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/** One row of the City table, exactly as the backend sends it. */
export type City = {
  id: number;
  countryName: string; // parent country, shown for context only
  stateName: string; // parent state, shown for context only
  name: string; // the city name itself
};

/**
 * Columns of the City table.
 * Country and State are read-only context, so sorting is switched off for
 * them; only the City name can be sorted by the server.
 */
export const cityColumns: ColumnDef<City>[] = [
  {
    header: "COUNTRY",
    accessorKey: "countryName",
    enableSorting: false,
  },
  {
    header: "STATE",
    accessorKey: "stateName",
    enableSorting: false,
  },
  {
    header: "CITY",
    accessorKey: "name",
    enableSorting: true,
  },
];

/**
 * getCityFormConfig
 * -----------------
 * Builds the fields of the Add/Edit City popup. It is a function rather than a
 * constant because the dropdown choices are loaded from the server and the
 * State list has to be refreshed whenever the Country changes.
 *
 * @param countries       options for the Country dropdown.
 * @param states          options for the State dropdown (for the chosen country).
 * @param onCountryChange called with the new country id so the page can reload
 *                        the state list.
 * @returns the field list that DynamicForm renders.
 */
export const getCityFormConfig = (
  countries: any[],
  states: any[],
  onCountryChange: (countryId: number) => void
): Field[] => [
  {
    name: "countryId",
    label: "Country",
    type: "select",
    options: countries,
    required: true,
    onChange: onCountryChange, // reloads the State dropdown below
  },
  {
    name: "stateId",
    label: "State",
    type: "select",
    options: states,
    required: true,
  },
  {
    name: "name",
    label: "City",
    type: "text",
    required: true,
    max: 100, // database column limit
  },
];