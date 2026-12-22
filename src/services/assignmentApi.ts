/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  assignmentApi.ts file - server call that runs the assignment engine
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { apiHandler } from "./apiHandler";

/**
 * assignmentApi.ts — Assignment Engine service.
 *
 * Wraps the /assignment/trigger endpoint which runs the full assignment
 * pipeline (postal lookup → profile selection → candidate generation →
 * scoring → winner selection) and returns a detailed trace. In dry-run mode
 * nothing is persisted. TriggerOrderInput types the request payload.
 *
 *   POST /assignment/trigger?dryRun=true
 *   POST /assignment/reprocess/{orderId}
 */

/** The order details the Manual Trigger form collects from the user. */
export type TriggerOrderInput = {
  orderId: string; // reference of the order being tested
  orderType: string; // e.g. Installation, Repair
 serviceType: string; // service level requested
  shippingCountry: string; // customer address - country
  shippingState: string; // customer address - state
  shippingCity: string; // customer address - city
  shippingStreet: string; // customer address - street
  shippingPostalCode: string; // drives which hubs can cover the order
  sfdcOrderLink: string; // link back to the Salesforce record
  workOrderType: string; // work order classification
  claimOrderType: string; // claim classification, when applicable
  productType: string; // the product being delivered or serviced
};

/** The same details in the exact shape the backend endpoint expects. */
export type TriggerAssignmentPayload = {
  orderId: string;
  orderType: string;
  serviceType: string;   // ✅ Backend expects string
  shippingCountry: string;
  shippingState: string;
  shippingCity: string;
  shippingStreet: string;
  shippingPostalCode: string;
  sfdcOrderLink: string;
  workOrderType: string;
  claimOrderType: string;
  productType: string;
};

/**
 * triggerAssignment
 * -----------------
 * Runs the assignment engine for one order and returns the full trace of how
 * it reached its answer: which profile was picked, which hubs were considered,
 * how each scored, and which one won.
 *
 * @param data   the order details from the Manual Trigger form.
 * @param dryRun true (the default) tests the run without saving anything;
 *               false stores the outcome in the assignment log.
 * @returns the backend envelope holding the assignment trace.
 */
export const triggerAssignment = (
  data: TriggerAssignmentPayload,
  dryRun = true,
) =>
  apiHandler({
    url: "/assignment/trigger",
    method: "post",
    params: { dryRun },
    data,
    showSuccessToast: false, // the screen shows the trace instead of a pop-up
  });

/**
 * Re-runs the assignment pipeline for an order that has already been logged,
 * using the order details the backend has on file. Not a dry run — the result
 * is persisted, so the Assignment Log row is replaced by the new outcome.
 *
 * @param orderId reference of the order to run again (URL-encoded for safety).
 * @returns the backend envelope holding the new assignment result.
 */
export const reprocessAssignment = (orderId: string) =>
  apiHandler({
    url: `/assignment/reprocess/${encodeURIComponent(orderId)}`,
    method: "post",
    successMessage: "Order re-processed",
  });

