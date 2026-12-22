/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceClassificationMappingApi.ts file - server calls for classification-to-mapping checklists
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceClassificationMappingApi.ts — Service Classification Mapping service.
 *
 * Wraps the /serviceclassificationmapping endpoints used by the checklist screen:
 * load every classification for one partner-order mapping, and save the full set
 * of enabled classifications. Every call goes through the shared apiHandler.
 *
 *   GET  /serviceclassificationmapping/bypartnerordermapping/{id}
 *   POST /serviceclassificationmapping/save
 */
import { apiHandler } from "./apiHandler";

/** One row of the checklist, as the backend sends it. */
export type ClassificationChecklistItem = {
  serviceClassificationId: number;
  classificationName: string;
  classificationActive: boolean; // false → cannot be newly enabled
  mappingId: number | null; // null when never mapped
  enabled: boolean; // true → ticked in the checklist
};

/**
 * getClassificationMappingDetails
 * -------------------------------
 * Fetches one page of mapping rows for the overview table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, sort column, sort direction).
 * @returns the backend envelope holding the page of mapping rows.
 */
export const getClassificationMappingDetails = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/serviceclassificationmapping/showdata/${pageNo}/${pageSize}`,
    method: "get",
    params,
  });

/**
 * getClassificationMappingById
 * ----------------------------
 * Fetches one mapping row so the Edit form can be pre-filled.
 *
 * @param id database id of the mapping row.
 * @returns the backend envelope holding that one mapping row.
 */
export const getClassificationMappingById = (id: number) =>
  apiHandler({
    url: `/serviceclassificationmapping/getbyid/${id}`,
    method: "get",
  });

/**
 * getClassificationChecklist
 * --------------------------
 * Every classification for one partner-order mapping, ready to draw as a checklist.
 *
 * @param partnerOrderMappingId id of the partner-order mapping (from /map/getmapping).
 * @returns the backend envelope holding the checklist items.
 */
export const getClassificationChecklist = (partnerOrderMappingId: number) =>
  apiHandler({
    url: `/serviceclassificationmapping/bypartnerordermapping/${partnerOrderMappingId}`,
    method: "get",
  });

/**
 * saveClassificationMapping
 * -------------------------
 * Saves the whole enabled set in one call. Classifications not listed are
 * deactivated; an empty list disables everything. Nothing is deleted.
 *
 * @param partnerOrderMappingId id of the partner-order mapping.
 * @param classificationIds     every classification id that should be enabled.
 * @returns the backend envelope holding the save result.
 */
export const saveClassificationMapping = (
  partnerOrderMappingId: number,
  classificationIds: number[],
) =>
  apiHandler({
    url: "/serviceclassificationmapping/save",
    method: "post",
    data: { partnerOrderMappingId, classificationIds },
  });
