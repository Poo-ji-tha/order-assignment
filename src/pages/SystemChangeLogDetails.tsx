/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  SystemChangeLogDetails.tsx file - screen that shows the audit trail of all system changes
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * SystemChangeLogDetails — read-only audit/change log page.
 *
 * Renders a paginated table of system audit entries (getAuditLogs) with
 * entity-type and date filtering (getAuditEntityTypes), styling each row by
 * entity type.
 */
import { useEffect, useState } from "react";
import { Select, DatePicker } from "antd";
import DataTable from "../components/table/DataTable";
import { getAuditLogs, getAuditEntityTypes } from "../services/auditApi";
import type { ColumnDef } from "@tanstack/react-table";

type AuditRow = {
  id: number;
  entityType: string;
  changedBy: string;
  changedAt: string;
  action: string;
  description: string;
};

/* ───── Entity → color/icon mapping (matches the reference design) ───── */
type EntityStyle = {
  icon: string;
  bg: string;
  ring: string;
  chipBg: string;
  chipText: string;
};

const PALETTE: Record<string, EntityStyle> = {
  blue: {
    icon: "⚙️",
    bg: "bg-blue-50",
    ring: "text-blue-600",
    chipBg: "bg-blue-50",
    chipText: "text-blue-700",
  },
  green: {
    icon: "🏭",
    bg: "bg-green-50",
    ring: "text-green-600",
    chipBg: "bg-green-50",
    chipText: "text-green-700",
  },
  amber: {
    icon: "🚚",
    bg: "bg-amber-50",
    ring: "text-amber-600",
    chipBg: "bg-amber-50",
    chipText: "text-amber-700",
  },
  purple: {
    icon: "🔌",
    bg: "bg-purple-50",
    ring: "text-purple-600",
    chipBg: "bg-purple-50",
    chipText: "text-purple-700",
  },
  rose: {
    icon: "📍",
    bg: "bg-rose-50",
    ring: "text-rose-600",
    chipBg: "bg-rose-50",
    chipText: "text-rose-700",
  },
  indigo: {
    icon: "🧩",
    bg: "bg-indigo-50",
    ring: "text-indigo-600",
    chipBg: "bg-indigo-50",
    chipText: "text-indigo-700",
  },
  teal: {
    icon: "📦",
    bg: "bg-teal-50",
    ring: "text-teal-600",
    chipBg: "bg-teal-50",
    chipText: "text-teal-700",
  },
  pink: {
    icon: "👤",
    bg: "bg-pink-50",
    ring: "text-pink-600",
    chipBg: "bg-pink-50",
    chipText: "text-pink-700",
  },
};

const KEYWORD_TO_PALETTE: Array<[RegExp, keyof typeof PALETTE]> = [
  [/profile|algorithm/i, "blue"],
  [/^dc$|distribution|center|hub|3pl|partner/i, "green"],
  [/lmh|last.?mile|coverage|postal/i, "amber"],
  [/module|model|registry/i, "purple"],
  [/parameter/i, "indigo"],
  [/order|type/i, "teal"],
  [/user|role/i, "pink"],
];

const defaultStyle: EntityStyle = {
  icon: "📝",
  bg: "bg-gray-100",
  ring: "text-gray-600",
  chipBg: "bg-gray-100",
  chipText: "text-gray-700",
};

const styleFor = (entity?: string): EntityStyle => {
  if (!entity) return defaultStyle;
  for (const [re, key] of KEYWORD_TO_PALETTE) {
    if (re.test(entity)) return PALETTE[key];
  }
  return defaultStyle;
};

const formatDate = (iso: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const SystemChangeLogDetails = () => {
  const [data, setData] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [entityType, setEntityType] = useState<string | undefined>();
  const [fromDate, setFromDate] = useState<string | undefined>();
  const [toDate, setToDate] = useState<string | undefined>();

  const [entityTypes, setEntityTypes] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getAuditEntityTypes();
        const list = res?.data?.data || res?.data || [];
        setEntityTypes(list.map((t: string) => ({ label: t, value: t })));
      } catch {
        /* silent */
      }
    })();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (entityType) params.entityType = entityType;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      const res = await getAuditLogs({ pageNo, pageSize, ...params });
      const list = res?.data?.content || res?.data?.data || res?.data || [];
      const totalCount =
        res?.data?.totalElements || res?.data?.total || list.length;
      setData(list);
      setTotal(totalCount);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize, entityType, fromDate, toDate]);

  const columns: ColumnDef<AuditRow>[] = [
    {
      header: "ACTIVITY",
      accessorFn: (r) => r.description || r.action,
      cell: (info) => (
        <span className="text-sm text-gray-800">
          {(info.getValue() as string) || "-"}
        </span>
      ),
    },
    {
      header: "USER",
      accessorKey: "changedBy",
      cell: (info) => (
        <span className="text-sm text-gray-700">
          {(info.getValue() as string) || "-"}
        </span>
      ),
    },
    {
      header: "DATE",
      accessorKey: "changedAt",
      cell: (info) => (
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDate(info.getValue() as string)}
        </span>
      ),
    },
    {
      header: "ENTITY",
      accessorKey: "entityType",
      cell: (info) => {
        const v = (info.getValue() as string) || "-";
        const s = styleFor(v);
        return (
          <span
            className={`px-3 py-1 text-xs font-medium rounded-full ${s.chipBg} ${s.chipText}`}
          >
            {v}
          </span>
        );
      },
    },
  ];

  return (
    <>
      <div className="mb-5">
        <h1 className="page-title">System Change Log</h1>
        <p className="page-sub">Global audit feed across all entities</p>
      </div>

      <DataTable
        data={data}
        columns={columns}
        loading={loading}
        pagination
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip label="Entity">
              <Select
                allowClear
                placeholder="All"
                variant="borderless"
                value={entityType}
                className="min-w-[120px]"
                options={entityTypes}
                onChange={(v) => {
                  setEntityType(v);
                  setPageNo(1);
                }}
              />
            </FilterChip>
            <FilterChip label="📅 From">
              <DatePicker
                variant="borderless"
                placeholder="dd-mm-yyyy"
                format="DD-MM-YYYY"
                onChange={(d) => {
                  setFromDate(d?.format("YYYY-MM-DD"));
                  setPageNo(1);
                }}
              />
            </FilterChip>
            <FilterChip label="To">
              <DatePicker
                variant="borderless"
                placeholder="dd-mm-yyyy"
                format="DD-MM-YYYY"
                onChange={(d) => {
                  setToDate(d?.format("YYYY-MM-DD"));
                  setPageNo(1);
                }}
              />
            </FilterChip>
          </div>
        }
      />
    </>
  );
};

const FilterChip = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex items-center gap-1 bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-3 py-1">
    <span className="text-xs font-medium text-[var(--text2)] whitespace-nowrap">
      {label}:
    </span>
    {children}
  </div>
);

export default SystemChangeLogDetails;
