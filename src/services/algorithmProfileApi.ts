/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  algorithmProfileApi.ts file - server calls for algorithm profiles
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * algorithmProfileApi.ts — Algorithm Profile service.
 *
 * Wraps the /algorithmprofile endpoints for managing assignment algorithm
 * profiles: profile CRUD/listing, use-conditions (get/save/delete), profile
 * parameters and the parameters dropdown, plus a postal-code lookup. All calls
 * go through the shared apiHandler.
 *
 *   GET    /algorithmprofile/showdata/{pageNo}/{pageSize}
 *   GET    /algorithmprofile/list
 *   GET    /algorithmprofile/{id}
 *   POST   /algorithmprofile/save
 *   GET    /algorithmprofile/{profileId}/useconditions
 *   POST   /algorithmprofile/{profileId}/useconditions
 *   DELETE /algorithmprofile/useconditions/{conditionId}
 *   GET    /algorithmprofile/{profileId}/parameters
 *   GET    /algorithmprofile/parametersdropdown
 *   POST   /algorithmprofile/saveparameters
 *
 * LOCATION
 *   GET    /postalcode/list/{cityId}
 */

/* ============================================
 * PROFILES
 * ============================================ */

/**
 * getProfiles
 * -----------
 * Fetches the algorithm profiles shown in the profile list.
 *
 * @param pageNo   page number (kept for a consistent call signature).
 * @param pageSize rows per page (kept for a consistent call signature).
 * @param params   search text and any other filters, sent as query values.
 * @returns the backend envelope holding the profile rows.
 */
export const getProfiles = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/algorithmprofile/showdata`,
    method: "get",
    params,
  });

/**
 * listProfiles
 * ------------
 * Fetches every profile as a simple list, used to fill dropdowns such as the
 * profile picker on the Version History and Profile Diff screens.
 *
 * @returns the backend envelope holding the list of profiles.
 */
export const listProfiles = () =>
  apiHandler({
    url: "/algorithmprofile/list",
    method: "get",
  });

/**
 * getProfileById
 * --------------
 * Fetches one complete profile, including its settings, so the editor can
 * open it.
 *
 * @param id database id of the profile.
 * @returns the backend envelope holding that one profile.
 */
export const getProfileById = (id: number) =>
  apiHandler({
    url: `/algorithmprofile/${id}`,
    method: "get",
  });

/**
 * saveProfile
 * -----------
 * Creates a new profile, or updates an existing one when the payload carries
 * an id. Each save also records a new version in the version history.
 *
 * @param data the profile values built by the editor.
 * @returns the backend envelope holding the saved profile.
 */
export const saveProfile = (data: unknown) =>
  apiHandler({
    url: "/algorithmprofile/save",
    method: "post",
    data,
  });

/* ============================================
 * USE CONDITIONS
 * ============================================ */

/**
 * getUseConditions
 * ----------------
 * Fetches the "use conditions" of a profile — the rules that decide when this
 * profile is the one the engine should apply to an order.
 *
 * @param profileId database id of the profile.
 * @returns the backend envelope holding the condition rows.
 */
export const getUseConditions = (profileId: number) =>
  apiHandler({
    url: `/algorithmprofile/${profileId}/useconditions`,
    method: "get",
  });

/**
 * saveUseConditions
 * -----------------
 * Replaces the profile's use conditions with the list the editor built.
 *
 * @param profileId database id of the profile.
 * @param data      the full set of conditions to store.
 * @returns the backend envelope confirming the save.
 */
export const saveUseConditions = (profileId: number, data: any[]) =>
  apiHandler({
    url: `/algorithmprofile/${profileId}/useconditions`,
    method: "post",
    data,
  });

/**
 * deleteUseCondition
 * ------------------
 * Removes one use condition from its profile.
 *
 * @param conditionId database id of the condition to delete.
 * @returns the backend envelope confirming the delete.
 */
export const deleteUseCondition = (conditionId: number) =>
  apiHandler({
    url: `/algorithmprofile/useconditions/${conditionId}`,
    method: "delete",
  });

/* ============================================
 * PARAMETERS
 * ============================================ */

/**
 * getProfileParameters
 * --------------------
 * Fetches the scoring parameters attached to a profile, together with the
 * weight given to each one.
 *
 * @param profileId database id of the profile.
 * @returns the backend envelope holding the weighted parameter rows.
 */
export const getProfileParameters = (profileId: number) =>
  apiHandler({
    url: `/algorithmprofile/${profileId}/parameters`,
    method: "get",
  });

/**
 * getParametersDropdown
 * ---------------------
 * Fetches every parameter that can be added to a profile, for the "add
 * parameter" dropdown in the editor.
 *
 * @returns the backend envelope holding the list of parameters.
 */
export const getParametersDropdown = () =>
  apiHandler({
    url: "/algorithmprofile/parametersdropdown",
    method: "get",
    showSuccessToast: false, // silent lookup - no pop-up needed
  });

/**
 * saveProfileParameters
 * ---------------------
 * Saves the profile's parameter list and the weight of each parameter.
 *
 * @param data the parameter rows built by the editor.
 * @returns the backend envelope confirming the save.
 */
export const saveProfileParameters = (data: unknown) =>
  apiHandler({
    url: "/algorithmprofile/saveparameters",
    method: "post",
    data,
  });

/* ============================================
 * POSTAL CODES
 * ============================================ */

/**
 * listPostalCodes
 * ---------------
 * Fetches the postal codes of one city. The profile editor uses it when a use
 * condition is limited to a particular area.
 *
 * @param cityId database id of the chosen city.
 * @returns the backend envelope holding the list of postal codes.
 */
export const listPostalCodes = (cityId: number) =>
  apiHandler({
    url: `/postalcode/list/${cityId}`,
    method: "get",
  });
