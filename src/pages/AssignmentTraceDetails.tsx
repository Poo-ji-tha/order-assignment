/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  AssignmentTraceDetails.tsx file - screen that replays the assignment steps for one past order
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Spin, message } from "antd";
import { traceAssignment } from "../services/assignmentLogApi";
import AssignmentTrace, {
  unwrapTriggerData,
  type TriggerData,
} from "../components/trace/AssignmentTrace";

/**
 * AssignmentTraceDetails — full assignment-pipeline debug view for one order.
 *
 * Opened from the Assignment Log table with an orderId route param. Fetches the
 * trace (traceAssignment / /assignmentlog/trace/{orderId}) and renders it via
 * the shared <AssignmentTrace /> component.
 */
const AssignmentTraceDetails = () => {
  const { orderId = "" } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<TriggerData | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await traceAssignment(orderId);
        if (active) setResult(unwrapTriggerData(res));
      } catch {
        message.error("Failed to load trace");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <>
      <div className="mb-4 text-xs text-gray-400">
        Assignment Execution <span className="mx-1">›</span> Trace View
      </div>

      <Button onClick={() => navigate("/assignment-log")} className="mb-4">
        ← Back to Log
      </Button>

      <div className="mb-5">
        <h1 className="text-2xl font-semibold">
          Assignment Trace — {result?.orderNumber || orderId}
        </h1>
        <p className="mt-1 text-sm text-gray-500">Full pipeline debug view</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spin />
        </div>
      ) : result ? (
        <AssignmentTrace result={result} />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-500">
          No trace data found for this order.
        </div>
      )}
    </>
  );
};

export default AssignmentTraceDetails;
