/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  locationNames.ts file - helper that turns country / state / city ids into readable names
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * locationNames — Resolves country/state/city IDs to display names.
 *
 * Helper for the assignment log: the API returns customer location as IDs
 * only, so this module fetches the cascading country/state/city lists, caches
 * every lookup at module scope, and attaches resolved names to each row.
 */
import api from "../services/api";

/**
 * ============================================
 * Location name resolver
 * ============================================
 * The assignment-log API returns the customer location as IDs only
 * (countryId / stateId / cityId) — not names. This helper resolves those IDs
 * to display names using the cascading location endpoints, caching every
 * lookup at module scope so a given country/state/city is fetched at most once
 * per session.
 *
 *   GET /country/list
 *   GET /state/list/{countryId}
 *   GET /city/list/{stateId}
 */

/** Shape of the postal-code block the assignment log returns (ids only). */
type PostalCode = {
  countryId?: number | null;
  stateId?: number | null;
  cityId?: number | null;
} | null;

/** Any row that carries a customer postal code we can resolve names for. */
type LocatableRow = {
  customerPostalCode?: PostalCode;
  [key: string]: unknown;
};

/** The same row plus the three readable location names. */
export type WithLocationNames<T> = T & {
  countryName: string | null;
  stateName: string | null;
  cityName: string | null;
};

/* ---------------------------------------------------------------------------
 * Caches. These live at module level (not inside a component), so a country /
 * state / city is fetched at most once for the whole browser session.
 * ------------------------------------------------------------------------- */
const countryMap = new Map<number, string>(); // countryId -> country name
const stateMap = new Map<number, string>(); // stateId   -> state name
const cityMap = new Map<number, string>(); // cityId    -> city name

/* Remembers which lists have already been downloaded, to avoid repeat calls. */
const loadedStatesForCountry = new Set<number>();
const loadedCitiesForState = new Set<number>();
let countriesLoaded = false;

/**
 * unwrapList
 * ----------
 * Pulls the array out of the backend's { status, message, data } envelope,
 * which is sometimes nested one level deeper.
 *
 * @param res raw axios response (or anything envelope-shaped).
 * @returns the list inside, or an empty array when the shape is unexpected.
 */
const unwrapList = (res: unknown): any[] => {
  const r = res as any;
  const data = r?.data?.data ?? r?.data ?? r;
  return Array.isArray(data) ? data : [];
};

/**
 * loadCountries
 * -------------
 * Downloads the full country list once and fills the country cache.
 *
 * @returns nothing; failures are ignored so names simply stay blank.
 */
const loadCountries = async () => {
  if (countriesLoaded) return; // already have them
  try {
    const res = await api.get("/country/list");
    unwrapList(res).forEach((c: any) => countryMap.set(c.id, c.name?.trim?.() ?? c.name));
  } catch {
    /* silent — names just fall back to "-" */
  }
  // Mark as done even on failure so we don't retry on every page render.
  countriesLoaded = true;
};

/**
 * loadStates
 * ----------
 * Downloads the states of one country (once) and fills the state cache.
 *
 * @param countryId id of the country whose states are needed.
 * @returns nothing.
 */
const loadStates = async (countryId: number) => {
  if (loadedStatesForCountry.has(countryId)) return; // already fetched
  try {
    const res = await api.get(`/state/list/${countryId}`);
    unwrapList(res).forEach((s: any) => stateMap.set(s.id, s.name));
  } catch {
    /* silent */
  }
  loadedStatesForCountry.add(countryId);
};

/**
 * loadCities
 * ----------
 * Downloads the cities of one state (once) and fills the city cache.
 *
 * @param stateId id of the state whose cities are needed.
 * @returns nothing.
 */
const loadCities = async (stateId: number) => {
  if (loadedCitiesForState.has(stateId)) return; // already fetched
  try {
    const res = await api.get(`/city/list/${stateId}`);
    unwrapList(res).forEach((c: any) => cityMap.set(c.id, c.name));
  } catch {
    /* silent */
  }
  loadedCitiesForState.add(stateId);
};

/**
 * resolveAssignmentLocations
 * --------------------------
 * Adds readable country / state / city names to a page of assignment-log rows.
 * Only the ids actually present on the page are looked up, and cached ids are
 * skipped, so one page of 10 rows costs only a few requests at most.
 *
 * @param rows the page of rows straight from the assignment-log API.
 * @returns new row objects with countryName, stateName and cityName added
 *          (null where the id was missing or could not be resolved).
 */
export const resolveAssignmentLocations = async <T extends LocatableRow>(
  rows: T[],
): Promise<WithLocationNames<T>[]> => {
  // Nothing to do for an empty or invalid page.
  if (!Array.isArray(rows) || rows.length === 0) {
    return (rows ?? []) as WithLocationNames<T>[];
  }

  // Step 1 - the country list is small, so always make sure it is cached.
  await loadCountries();

  // Step 2 - collect the distinct country ids on this page and load their states.
  const countryIds = new Set<number>();
  rows.forEach((r) => {
    const id = r.customerPostalCode?.countryId;
    if (id) countryIds.add(id);
  });
  await Promise.all([...countryIds].map(loadStates));

  // Step 3 - collect the distinct state ids on this page and load their cities.
  const stateIds = new Set<number>();
  rows.forEach((r) => {
    const id = r.customerPostalCode?.stateId;
    if (id) stateIds.add(id);
  });
  await Promise.all([...stateIds].map(loadCities));

  // Step 4 - copy each row and attach the three names read from the caches.
  return rows.map((r) => {
    const pc = r.customerPostalCode;
    return {
      ...r,
      countryName: pc?.countryId ? (countryMap.get(pc.countryId) ?? null) : null,
      stateName: pc?.stateId ? (stateMap.get(pc.stateId) ?? null) : null,
      cityName: pc?.cityId ? (cityMap.get(pc.cityId) ?? null) : null,
    };
  });
};
