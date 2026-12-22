/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  serviceCategoryApi.ts file - server calls for service categories and their priorities
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * serviceCategoryApi.ts — Service Category service.
 *
 * Wraps the /servicecategory endpoints (paginated listing, create-or-update,
 * fetch by id, dropdown list, priority editing/bulk-update) plus related
 * dropdown lookups for partners and order types. Export uses the raw `api`
 * client for the file blob; the rest go through the shared apiHandler.
 *
 *   GET  /servicecategory/showdata/{pageNo}/{pageSize}
 *   POST /servicecategory/save
 *   GET  /servicecategory/getbyid/{id}
 *   GET  /servicecategory/list
 *   GET  /servicecategory/export?exportType=XLSX|CSV
 *   GET  /servicecategory/editgpriority
 *   POST /servicecategory/updatepriority
 *   GET  /partner/list
 *   GET  /map/getordersbypartner/{id}
 *   GET  /map/getmapping/{partnerId}/{orderTypeId}
 */

import { apiHandler } from "./apiHandler";
import api from "./api";

/**
 * getServiceCategories
 * --------------------
 * GET LIST — fetches one page of service categories for the table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of category rows.
 */
export const getServiceCategories = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/servicecategory/showdata/${pageNo}/${pageSize}`, // ✅ always required
    method: "get",
    params, // 🔥 only send filters/sort conditionally
  });

/**
 * createServiceCategory
 * ---------------------
 * CREATE — saves a service category. The backend updates instead of creating
 * when the payload carries an id.
 *
 * @param data the category values collected by the form.
 * @returns the backend envelope holding the saved category.
 */
export const createServiceCategory = (data: unknown) =>
  apiHandler({
    url: "/servicecategory/save",
    method: "post",
    data,
  });

/**
 * getServiceCategoryById
 * ----------------------
 * GET BY ID — fetches a single category so the Edit form can be pre-filled.
 *
 * @param id database id of the service category.
 * @returns the backend envelope holding that one category.
 */
export const getServiceCategoryById = (id: number) =>
  apiHandler({
    url: `/servicecategory/getbyid/${id}`,
    method: "get",
  });

/**
 * listOfPlPartners
 * ----------------
 * List of 3PL Partners for dropdown — the first step of the cascade on the
 * Add/Edit Service Category form.
 *
 * @returns the backend envelope holding the list of partners.
 */
export const listOfPlPartners = () =>
  apiHandler({
    url: "/partner/list",
    method: "get",
  });

/**
 * listOfOrderTypes
 * ----------------
 * List of Order Types by selected partner id for dropdown — the second step
 * of the cascade; only order types that partner handles are returned.
 *
 * @param id database id of the chosen partner.
 * @returns the backend envelope holding that partner's order types.
 */
export const listOfOrderTypes = (id: number) =>
  apiHandler({
    url: `/map/getordersbypartner/${id}`,
    method: "get",
  });

/**
 * listOfServiceCategories
 * -----------------------
 * List of Service Categories for dropdown.
 *
 * @returns the backend envelope holding the list of categories.
 */
export const listOfServiceCategories = () =>
  apiHandler({
    url: `/servicecategory/list`,
    method: "get",
  });

/**
 * getPartnerOrderTypeMapping
 * --------------------------
 * TO PartnerOrderType mapping object — finds the mapping row that links one
 * partner to one order type. Its id is what the save call actually stores.
 *
 * @param partnerId   database id of the chosen partner.
 * @param orderTypeId database id of the chosen order type.
 * @returns the backend envelope holding the mapping.
 */
export const getPartnerOrderTypeMapping = (partnerId: number, orderTypeId: number) =>
  apiHandler({
    url: `/map/getmapping/${partnerId}/${orderTypeId}`,
    method: "get",
  });

/**
 * exportServiceCategories
 * -----------------------
 * EXPORT (XLSX | CSV)
 *   GET /servicecategory/export?exportType=XLSX|CSV
 *
 * @param exportType "XLSX" for Excel (default) or "CSV" for plain text.
 * @returns the axios response whose data is the file content.
 */
export const exportServiceCategories = (exportType: "XLSX" | "CSV" = "XLSX") =>
  api.get("/servicecategory/export", {
    params: { exportType },
    responseType: "blob", // keep the bytes as a file
    withCredentials: true,
  });

/**
 * getEditPriorityData
 * -------------------
 * EDIT PRIORITY screen data
 *   GET /servicecategory/editgpriority
 *   → { serviceCategoryList: [...], generalPriorityList: [1,2,3,...] }
 * One call gives the popup both the rows to edit and the priority values that
 * may be chosen for them.
 *
 * @returns the backend envelope holding both lists.
 */
export const getEditPriorityData = () =>
  apiHandler({ url: "/servicecategory/editgpriority", method: "get" });

/**
 * updateServiceCategoryPriorities
 * -------------------------------
 * BULK UPDATE priorities
 *   POST /servicecategory/updatepriority
 *   payload: [{ id, generalPriority }, ...]
 *
 * @param data every row the user changed, with its new priority.
 * @returns the backend envelope confirming the update.
 */
export const updateServiceCategoryPriorities = (
  data: { id: number; generalPriority: number }[],
) =>
  apiHandler({
    url: "/servicecategory/updatepriority",
    method: "post",
    data,
  });

/**
 * getGeneralPriorityList
 * ----------------------
 * Fetches the priority values that may be assigned to a service category.
 *
 * @returns the backend envelope holding the allowed priority numbers.
 */
  export const getGeneralPriorityList = () =>
  apiHandler({
    url: "/servicecategory/generalprioritylist",
    method: "get",
  });

/**
 * getCategoryTypes
 * ----------------
 * Fetches one page of category types for the Category Type table.
 *
 * @param pageNo   page number to show, starting at 1.
 * @param pageSize how many rows to return per page.
 * @param params   any extra filters (search text, status, sorting).
 * @returns the backend envelope holding the page of category-type rows.
 */
export const getCategoryTypes = ({
  pageNo = 1,
  pageSize = 10,
  ...params
}: Record<string, any>) =>
  apiHandler({
    url: `/categorytype/showdata/${pageNo}/${pageSize}`, // ✅ always required
    method: "get",
    params, // 🔥 only send filters/sort conditionally
  });

/**
 * createCategoryType
 * ------------------
 * Saves a category type; the backend updates instead of creating when the
 * payload carries an id.
 *
 * @param data the category-type values collected by the form.
 * @returns the backend envelope holding the saved record.
 */
  export const createCategoryType = (data: unknown) =>
  apiHandler({
    url: "/categorytype/save",
    method: "post",
    data,
  });

/**
 * getCategoryTypeById
 * -------------------
 * Fetches a single category type so the Edit form can be pre-filled.
 *
 * @param id database id of the category type.
 * @returns the backend envelope holding that one record.
 */
  export const getCategoryTypeById = (id: number) =>
    apiHandler({
      url: `/categorytype/getbyid/${id}`,
      method: "get",
    });

/**
 * deleteCategoryTypeById
 * ----------------------
 * Removes a category type for good.
 *
 * @param id database id of the category type to delete.
 * @returns the backend envelope confirming the delete.
 */
    export const deleteCategoryTypeById = (id: number) =>
    apiHandler({
      url: `/categorytype/delete/${id}`,
      method: "delete",
    });

/**
 * listOfCategoryTypesByOrderType
 * ------------------------------
 * Fetches the category types that belong to one order type, for cascading
 * dropdowns.
 *
 * @param id database id of the chosen order type.
 * @returns the backend envelope holding the matching category types.
 */
    export const listOfCategoryTypesByOrderType = (id: number) =>
      apiHandler({
        url: `/categorytype/list/${id}`,
        method: "get",
      });