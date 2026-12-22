/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  locationApi.ts file - server calls that look up countries, states and cities
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";


/**
 * locationApi.ts — Location lookup service.
 *
 * Wraps the geography endpoints powering cascading dropdowns (country → state
 * → city → postal code) and exports the related row types. All calls go
 * through the shared apiHandler.
 *
 *   GET /country/list
 *   GET /state/list/{countryId}
 *   GET /city/list/{stateId}
 *   GET /postalcode/list/{cityId}
 */

/** One country option, as returned by /country/list. */
export type Country = { id: number; name: string; code: string };

/** One state option; countryId links it back to its parent country. */
export type StateRow = {
  id: number;
  countryId: number;
  name: string;
  code: string;
};

/** One city option; stateId links it back to its parent state. */
export type CityRow = {
  id: number;
  countryId: number;
  stateId: number;
  name: string;
};

/**
 * listCountries
 * -------------
 * Fetches every country. This is the first step of the location cascade.
 *
 * @returns the backend envelope holding the list of countries.
 */
export const listCountries = () =>
  apiHandler({ url: "/country/list", method: "get" });

/**
 * listStates
 * ----------
 * Fetches the states of one country. Called when the Country dropdown changes.
 *
 * @param countryId database id of the chosen country.
 * @returns the backend envelope holding the list of states.
 */
export const listStates = (countryId: number) =>
  apiHandler({ url: `/state/list/${countryId}`, method: "get" });

/**
 * listCities
 * ----------
 * Fetches the cities of one state. Called when the State dropdown changes.
 *
 * @param stateId database id of the chosen state.
 * @returns the backend envelope holding the list of cities.
 */
export const listCities = (stateId: number) =>
  apiHandler({ url: `/city/list/${stateId}`, method: "get" });

/** One postal-code option; cityId links it back to its parent city. */
export type PostalCodeRow = {
  id: number;
  countryId: number;
  stateId: number;
  cityId: number;
  zipCode: string;
};

/**
 * listPostalCodes
 * ---------------
 * Fetches the postal codes of one city — the last step of the cascade.
 *
 * @param cityId database id of the chosen city.
 * @returns the backend envelope holding the list of postal codes.
 */
export const listPostalCodes = (cityId: number) =>
  apiHandler({ url: `/postalcode/list/${cityId}`, method: "get" });
