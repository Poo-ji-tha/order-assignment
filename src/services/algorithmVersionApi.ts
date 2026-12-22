/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  algorithmVersionApi.ts file - server calls for algorithm profile versions and comparisons
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * algorithmVersionApi.ts — Algorithm version history service.
 *
 * Wraps the /algorithmversion endpoints used to browse, inspect, diff and
 * restore saved versions of algorithm profiles. All calls go through the
 * shared apiHandler.
 *
 *   GET   /algorithmversion/profiles                              — dropdown of profile {id,name}
 *   GET   /algorithmversion/showdata/{pageNo}/{pageSize}?search=  — paginated version history
 *   GET   /algorithmversion/{profileId}                           — all versions for one profile
 *   GET   /algorithmversion/{profileId}/{version}                 — single version snapshot
 *   GET   /algorithmversion/compare/{profileId}/{v1}/{v2}         — diff between two versions
 *   POST  /algorithmversion/{profileId}/restore/{version}         — restore (creates new version)
 */

/**
 * getVersionProfilesDropdown
 * --------------------------
 * Fetches the profiles that have a version history, for the "Profile" filter
 * on the Version History and Profile Diff screens.
 *
 * @returns the backend envelope holding { id, name } pairs.
 */
export const getVersionProfilesDropdown = () =>
  apiHandler({ url: "/algorithmversion/profiles", method: "get" });

/**
 * getAllVersionHistory
 * --------------------
 * Fetches one page of the version timeline across all profiles.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   optional search text and profile filter.
 * @returns the backend envelope holding the page of version rows.
 */
export const getAllVersionHistory = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/algorithmversion/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getVersionsByProfile
 * --------------------
 * Fetches every saved version of one profile. The Diff screen uses it to fill
 * its two "compare" dropdowns.
 *
 * @param profileId database id of the profile.
 * @returns the backend envelope holding that profile's versions.
 */
export const getVersionsByProfile = (profileId: number) =>
  apiHandler({ url: `/algorithmversion/${profileId}`, method: "get" });

/**
 * getProfileVersion
 * -----------------
 * Fetches one exact snapshot of a profile as it looked at that version.
 *
 * @param profileId database id of the profile.
 * @param version   version number to read.
 * @returns the backend envelope holding the snapshot.
 */
export const getProfileVersion = (profileId: number, version: number) =>
  apiHandler({
    url: `/algorithmversion/${profileId}/${version}`,
    method: "get",
  });

/**
 * compareVersions
 * ---------------
 * Asks the backend for the differences between two versions of one profile.
 *
 * @param profileId database id of the profile.
 * @param v1        the older version number.
 * @param v2        the newer version number.
 * @returns the backend envelope holding the list of differences.
 */
export const compareVersions = (profileId: number, v1: number, v2: number) =>
  apiHandler({
    url: `/algorithmversion/compare/${profileId}/${v1}/${v2}`,
    method: "get",
  });

/**
 * restoreVersion
 * --------------
 * Brings an older version back into use. The backend does not overwrite
 * history — it copies the old settings forward as a brand-new version.
 *
 * @param profileId database id of the profile.
 * @param version   version number to bring back.
 * @returns the backend envelope holding the newly created version.
 */
export const restoreVersion = (profileId: number, version: number) =>
  apiHandler({
    url: `/algorithmversion/${profileId}/restore/${version}`,
    method: "post",
  });
