/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  AssignmentLogDetails.tsx file - screen that lists every order the engine has assigned
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";

import {
  assignmentLogColumns,
  type AssignmentLog,
} from "../data/assignmentLogData";
import {
  getAssignmentLogs,
  exportAssignmentLogs,
} from "../services/assignmentLogApi";
import { reprocessAssignment } from "../services/assignmentApi";
import { resolveAssignmentLocations } from "../utils/locationNames";
import { usePermissions } from "../utils/permissions";

/**
 * AssignmentLogDetails — read-only list page for assignment logs.
 *
 * Renders a paginated, searchable/sortable table of assignment logs
 * (getAssignmentLogs), resolving country/state/city IDs to names before
 * display. Supports exporting logs and navigating into a log's trace detail.
 */
const AssignmentLogDetails = () => {
  const navigate = useNavigate();
  const { canMutate } = usePermissions();

  const [data, setData] = useState<AssignmentLog[]>([]);
  const [loading, setLoading] = useState(false);
  /** orderId currently being re-processed — drives that row's button spinner. */
  const [reprocessingId, setReprocessingId] = useState<string | null>(null);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState<any>({
    search: "",
  });

  // ✅ initially NO sorting
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  /* ================= FETCH ================= */
  const fetchData = async () => {
    try {
      setLoading(true);

      const params: any = {};

      // ✅ add sorting ONLY when user clicks sort
      if (sortBy && sortDir) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }

      // search
      if (filters.search) {
        params.search = filters.search;
      }

      const res = await getAssignmentLogs({
        pageNo,
        pageSize,
        ...params,
      });

      const payload = res?.data?.data || res?.data || {};

      const list = payload?.content || payload?.data || [];

      const totalCount =
        payload?.totalElements || payload?.total || list.length;

      // Resolve country/state/city IDs → names before rendering.
      const enriched = await resolveAssignmentLocations(list as AssignmentLog[]);

      setData(enriched);
      setTotal(totalCount);
    } catch {
      /* error surfaced via toast / axios interceptor */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize, filters, sortBy, sortDir]);

  /* ================= TRACE ================= */
  const openTrace = (orderId: string) =>
    navigate(`/assignment-log/trace/${encodeURIComponent(orderId)}`);

  /* ================= RE-PROCESS ================= */
  /**
   * Re-runs the pipeline for this order and reloads the page so the row shows
   * the new outcome. Errors are surfaced by apiHandler's toast.
   */
  const handleReprocess = async (orderId: string) => {
    try {
      setReprocessingId(orderId);
      await reprocessAssignment(orderId);
      await fetchData();
    } catch {
      /* error surfaced via toast / axios interceptor */
    } finally {
      setReprocessingId(null);
    }
  };


  return (
    <>
      <DataTable
        title="Assignment Log"
        description="Full pipeline audit for all order assignments"
        data={data}
        columns={assignmentLogColumns}
        loading={loading}
        search
        pagination
        sorting
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        onSearch={(v) => {
          setPageNo(1);

          setFilters({
            search: v,
          });
        }}
        searchValue={filters.search || ""}
        onSort={(column, direction) => {
          setPageNo(1);

          // ✅ now sorting added ONLY after click
          setSortBy(column);
          setSortDir(direction);
        }} toolbarActions={
                <div className="flex items-center gap-2">
                  
                  <ExportButton exporter={exportAssignmentLogs} baseFileName="assignment-log" />
                </div>
              }
       /* SFDC link + Trace are read-only, so viewers keep the Actions column. */
       viewerActions
       actions={(row) => (
          <div className="flex gap-2">
            {row.sfdcOrderLink && (
              <a
                href={row.sfdcOrderLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
              >
                <Button size="small">
                  SFDC ↗
                </Button>
              </a>
            )}

            <Button
              size="small"
              onClick={() => openTrace(row.orderId)}
            >
              Trace
            </Button>

            {/* Re-processing writes a new assignment, so viewers don't get it. */}
            {canMutate && (
              <Button
                size="small"
                loading={reprocessingId === row.orderId}
                disabled={row.errorStatus === null || reprocessingId !== null}
                onClick={() => handleReprocess(row.orderId)}
              >
                Re-process
              </Button>
            )}
          </div>
        )}
      />
      
    </>
  );
};

export default AssignmentLogDetails;
