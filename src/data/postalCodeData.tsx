/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  postalCodeData.tsx file - row shape, table columns and form fields for postal codes
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * postalCodeData — Postal Code table columns + Add/Edit form config.
 *
 * Keeps the look of the Postal Code screen out of the page component. The
 * latitude/longitude values stored here are what the Coverage map uses to draw
 * each covered area.
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/** One row of the Postal Code table, as the backend sends it. */
export type PostalCode = {
  id: number;
  countryName: string; // parent country, shown for context
  stateName: string; // parent state, shown for context
  cityName: string; // parent city, shown for context
  zipCode: string; // the postal code itself
  latitude: number; // map position - north/south
  longitude: number; // map position - east/west
};

/** Columns of the Postal Code table. */
export const postalCodeColumns: ColumnDef<PostalCode>[] = [
  {
    header: "COUNTRY",
    accessorKey: "countryName",
  },
  {
    header: "STATE",
    accessorKey: "stateName",
    enableSorting: false, 
  },
  {
    header: "CITY",
    accessorKey: "cityName",
    enableSorting: false,
    
  },
  {
    header: "POSTAL CODE",
    accessorKey: "zipCode",
  },
  // Coordinates aren't a meaningful sort key — no header sorting on these.
  {
    header: "LATITUDE",
    accessorKey: "latitude",
    enableSorting: false,
  },
  {
    header: "LONGITUDE",
    accessorKey: "longitude",
    enableSorting: false,
  },
];

/**
 * getPostalCodeFormConfig
 * -----------------------
 * Builds the fields of the Add/Edit Postal Code popup. The first three fields
 * form a cascade: choosing a country reloads the states, and choosing a state
 * reloads the cities.
 *
 * @param countries       options for the Country dropdown.
 * @param states          options for the State dropdown.
 * @param cities          options for the City dropdown.
 * @param onCountryChange called with the new country id so the page can reload
 *                        the state list.
 * @param onStateChange   called with the new state id so the page can reload
 *                        the city list.
 * @returns the field list that DynamicForm renders.
 */
export const getPostalCodeFormConfig = (
  countries: any[],
  states: any[],
  cities: any[],
  onCountryChange?: (countryId: number) => void,
  onStateChange?: (stateId: number) => void
): Field[] => [
  {
    name: "countryId",
    label: "Country",
    type: "select",
    options: countries,
    required: true,
    onChange: onCountryChange, // reloads the State dropdown
  },
  {
    name: "stateId",
    label: "State",
    type: "select",
    options: states,
    required: true,
    onChange: onStateChange, // reloads the City dropdown
  },
  {
    name: "cityId",
    label: "City",
    type: "select",
    options: cities,
    required: true,
  },
  {
    name: "zipCode",
    label: "Postal Code",
    type: "text",
    required: true,
    max: 255,
  },
  {
    name: "latitude",
    label: "Latitude",
     required: true,
    type: "number",
    max: 38,
  },
  {
    name: "longitude",
    label: "Longitude",
     required: true,
    type: "number",
    max: 38,
  },
];