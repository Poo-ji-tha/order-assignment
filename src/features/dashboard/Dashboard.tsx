/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  Dashboard.tsx file - dashboard screen with counts, recent orders and recent changes
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import DashboardCard from "./DashBoardCard";
import {
  getDashboardStats,
  type DashboardStats,
} from "../../services/dashboardApi";
import { getAssignmentLogs } from "../../services/assignmentLogApi";
import { getAuditLogs } from "../../services/auditApi";
import { resolveAssignmentLocations } from "../../utils/locationNames";
import Loader from "../../components/layout/Loader";
import {
  assignmentLogColumns,
  type AssignmentLog,
} from "../../data/assignmentLogData";
import { Button } from "antd";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

type CardConfig = {
  title: string;
  value: string | number;
  sub: string;
  color: string;
};

const buildCards = (s: DashboardStats): CardConfig[] => {
  const inactivePartners = Math.max(
    0,
    (s.totalPartners ?? 0) - (s.activePartners ?? 0),
  );

  return [
    {
      title: "TOTAL 3PL PARTNERS",
      value: s.totalPartners ?? 0,
      sub: `${s.activePartners ?? 0} active`,
      color: "blue",
    },
    {
      title: "ACTIVE PARTNERS",
      value: s.activePartners ?? 0,
      sub: `${inactivePartners} inactive`,
      color: "green",
    },
    {
      title: "ALGORITHM PROFILES",
      value: s.totalProfiles ?? 0,
      sub: "Across all order types",
      color: "blue",
    },
    {
      title: "COVERAGE ENTRIES",
      value: s.totalCoverageEntries ?? 0,
      sub: "Postal code mappings",
      color: "warn",
    },
    {
      title: "TOTAL HUBS",
      value: s.totalHubs ?? 0,
      sub: "Total distribution hubs",
      color: "green",
    },
  
  ];
};

/* ───── helpers for the assignments + audit sections ───── */
/* Recent Assignments — renders the exact same columns as the Assignment Log
 * page by reusing `assignmentLogColumns` (limited to the 4 most recent rows). */
const RecentAssignmentsTable = ({
  rows,
  onTrace,
}: {
  rows: AssignmentLog[];
  onTrace: (orderId: string) => void;
}) => {
  const table = useReactTable({
    data: rows,
    columns: assignmentLogColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="overflow-x-auto thin-scroll">
      <table className="w-full text-sm">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((header) => (
                <th
                  key={header.id}
                  className="text-left px-4 py-3 text-text3 font-medium whitespace-nowrap"
                >
                  {flexRender(
                    header.column.columnDef.header,
                    header.getContext(),
                  )}
                </th>
              ))}
              <th className="text-left px-4 py-3 text-text3 font-medium">
                ACTIONS
              </th>
            </tr>
          ))}
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={assignmentLogColumns.length + 1}
                className="text-center text-text3 py-6 text-sm"
              >
                No recent assignments
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-t border-gray-100">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
                <td className="px-4 py-2.5">
                  <div className="flex gap-2">
                    {row.original.sfdcOrderLink && (
                      <a
                        href={row.original.sfdcOrderLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button size="small">SFDC ↗</Button>
                      </a>
                    )}

                    <Button
                      size="small"
                      onClick={() => onTrace(row.original.orderId)}
                    >
                      Trace
                    </Button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

const entityIcon = (entity?: string) => {
  const e = (entity || "").toLowerCase();
  if (/profile|algorithm/.test(e))
    return { icon: "⚙️", bg: "rgba(59,130,246,.15)" };
  if (/dc|distribution|partner|3pl/.test(e))
    return { icon: "🏭", bg: "rgba(16,185,129,.15)" };
  if (/lmh|hub|coverage|postal/.test(e))
    return { icon: "🚚", bg: "rgba(245,158,11,.15)" };
  if (/module|model|registry/.test(e))
    return { icon: "🔌", bg: "rgba(124,58,237,.15)" };
  if (/parameter/.test(e)) return { icon: "🧩", bg: "rgba(99,102,241,.15)" };
  if (/user|role/.test(e)) return { icon: "👤", bg: "rgba(219,39,119,.15)" };
  return { icon: "📝", bg: "rgba(107,114,128,.15)" };
};

const timeAgo = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso).getTime();
  if (Number.isNaN(d)) return iso;
  const diff = Math.max(0, Date.now() - d);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return `${days} d ago`;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [recentAssignments, setRecentAssignments] = useState<any[]>([]);
  const [recentAudits, setRecentAudits] = useState<any[]>([]);
  const loadDashboardData = async () => {
    try {
      setLoading(true);

      const [statsRes, assignRes, auditRes] = await Promise.all([
        getDashboardStats(),
        getAssignmentLogs({
          pageNo: 1,
          pageSize: 4,
        }),
        getAuditLogs({
          pageNo: 1,
          pageSize: 4,
        }),
      ]);

      setStats(statsRes?.data ?? statsRes);

      const assignPayload = assignRes?.data?.data || assignRes?.data || {};
      const assignList = assignPayload?.content || assignPayload?.data || [];

      const recent = Array.isArray(assignList) ? assignList.slice(0, 4) : [];
      // Resolve country/state/city IDs → names so the shared columns render.
      setRecentAssignments(await resolveAssignmentLocations(recent));

      const auditList =
        auditRes?.data?.content || auditRes?.data?.data || auditRes?.data || [];

      setRecentAudits(auditList.slice(0, 3));
    } catch {
      // handled by api interceptor
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadDashboardData();
  }, []);

  const cards = stats ? buildCards(stats) : [];

  return (
    <div className="relative min-h-[200px]">
      {/* Page header */}
      <div className="page-header flex items-start justify-between">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-sub">System overview and key metrics</div>
        </div>

        <button
          type="button"
          onClick={loadDashboardData}
          disabled={loading}
          className="
      inline-flex items-center gap-1.5
      px-3 py-1.5
      text-sm font-medium
      bg-white
      border border-gray-200
      rounded-lg
      shadow-sm
      hover:bg-gray-50
      disabled:opacity-50
      disabled:cursor-not-allowed
    "
        >
          <ArrowPathIcon
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      <Loader loading={loading} />

      {/* Stat cards */}
      {!loading && (
        <div className="stats-grid">
          {cards.map((card, index) => (
            <DashboardCard key={index} {...card} value={String(card.value)} />
          ))}
        </div>
      )}

      {/* Recent Assignments */}
      {!loading && (
        <div className="section-card">
          <div className="section-card-header">
            <div className="section-card-title">Recent Assignments</div>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => navigate("/assignment-log")}
            >
              View All
            </button>
          </div>
          <div className="section-card-body" style={{ padding: 0 }}>
            <RecentAssignmentsTable
              rows={recentAssignments}
              onTrace={(orderId) =>
                navigate(`/assignment-log/trace/${encodeURIComponent(orderId)}`)
              }
            />
          </div>
        </div>
      )}

      {/* Recent Audit Activity */}
      {!loading && (
        <div className="section-card">
          <div className="section-card-header">
            <div className="section-card-title">Recent Audit Activity</div>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => navigate("/system-log")}
            >
              View Log
            </button>
          </div>
          <div className="section-card-body">
            {recentAudits.length === 0 ? (
              <div className="text-center text-text3 py-6 text-sm">
                No recent activity
              </div>
            ) : (
              recentAudits.map((a, i) => {
                const style = entityIcon(a.entityType);
                return (
                  <div key={a.id ?? i} className="audit-item">
                    <div
                      className="audit-icon"
                      style={{ background: style.bg }}
                    >
                      {style.icon}
                    </div>
                    <div className="audit-body">
                      <div className="audit-title">
                        {a.description || a.action || "—"}
                      </div>
                      <div className="audit-meta">
                        {a.changedBy || "system"} · {timeAgo(a.changedAt)}
                        {a.entityType ? ` · ${a.entityType}` : ""}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
