/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  VersionHistoryDetails.tsx file - screen that lists and restores algorithm profile versions
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * VersionHistoryDetails — algorithm profile version history page.
 *
 * Renders a paginated table of profile versions (getAllVersionHistory),
 * filterable by profile. Lets the user inspect a version (VersionDetailModal)
 * and restore a prior version (restoreVersion).
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Modal, Select, message } from "antd";
import DataTable from "../components/table/DataTable";
import VersionDetailModal from "../components/form/VersionDetailModal";
import {
  getAllVersionHistory,
  restoreVersion,
  getVersionProfilesDropdown,
  getVersionsByProfile,
} from "../services/algorithmVersionApi";
import type { ColumnDef } from "@tanstack/react-table";

type VersionRow = {
  rowKey: string;
  profileId: number;
  profileName: string;
  version: number;
  createdBy: string;
  createdAt: string;
  changeReason: string;
  current: boolean;
};

const formatDate = (iso: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const VersionHistoryDetails = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<VersionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [profileFilter, setProfileFilter] = useState<number | undefined>();
  const [profiles, setProfiles] = useState<any[]>([]);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");

  const [restoreOpen, setRestoreOpen] = useState(false);
  const [pending, setPending] = useState<VersionRow | null>(null);

  // View modal state
  const [viewOpen, setViewOpen] = useState(false);
  const [viewRow, setViewRow] = useState<VersionRow | null>(null);

  /* ============ DROPDOWN ============ */
  useEffect(() => {
    (async () => {
      try {
        const res = await getVersionProfilesDropdown();
        const list = res?.data?.data || res?.data || [];
        setProfiles(list.map((p: any) => ({ label: p.name, value: p.id })));
      } catch {
        /* silent */
      }
    })();
  }, []);

  /* ============ FETCH ============ */
  const fetchData = async () => {
    try {
      setLoading(true);

      // Single-profile mode: dedicated endpoint returns one group with all versions.
      if (profileFilter) {
        const res = await getVersionsByProfile(profileFilter);
        const group = res?.data?.data ?? res?.data ?? res;
        const versions: any[] = group?.versions || [];
        const rows: VersionRow[] = versions.map((v: any) => ({
          rowKey: `${group?.profileId}-${v.version}`,
          profileId: group?.profileId,
          profileName: group?.profileName,
          version: v.version,
          createdBy: v.createdBy,
          createdAt: v.createdAt,
          changeReason: v.changeReason,
          current: !!v.current,
        }));
        setData(rows);
        setTotal(rows.length);
        return;
      }

      // No filter: paginated list of all profiles' versions
      const params: any = {};
      if (search) params.search = search;
      const res = await getAllVersionHistory({ pageNo, pageSize, ...params });
      const groups = res?.data?.content || res?.data?.data || res?.data || [];
      const totalCount =
        res?.data?.totalElements || res?.data?.total || groups.length;
      const rows: VersionRow[] = (groups as any[]).flatMap((g) =>
        (g.versions || []).map((v: any) => ({
          rowKey: `${g.profileId}-${v.version}`,
          profileId: g.profileId,
          profileName: g.profileName,
          version: v.version,
          createdBy: v.createdBy,
          createdAt: v.createdAt,
          changeReason: v.changeReason,
          current: !!v.current,
        })),
      );
      setData(rows);
      setTotal(totalCount);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize, search, profileFilter]);

  const askRestore = (row: VersionRow) => {
    setPending(row);
    setRestoreOpen(true);
  };

  const doRestore = async () => {
    if (!pending) return;
    try {
      await restoreVersion(pending.profileId, pending.version);
      message.success("Version restored — new version created");
      setRestoreOpen(false);
      setPending(null);
      fetchData();
    } catch {
      message.error("Restore failed");
    }
  };

  /**
   * Diff button → take the clicked row as the NEWER version (v2) and pick the
   * version immediately before it as the OLDER version (v1), then redirect to
   * the Profile Diff Viewer with both pre-selected.
   *
   * Falls back to the running version → clicked version pairing if the clicked
   * row is the oldest version (no previous exists).
   */
  const goToDiff = async (row: VersionRow) => {
    try {
      const res = await getVersionsByProfile(row.profileId);
      const payload = res?.data?.data ?? res?.data ?? res;
      const versionList: any[] = payload?.versions || [];
      const allVersions = versionList
        .map((v: any) => v.version)
        .sort((a: number, b: number) => b - a); // newest → oldest

      // Find the version immediately older than the clicked one
      const previous = allVersions.find((v: number) => v < row.version);

      let v1: number;
      let v2: number;
      if (previous != null) {
        v1 = previous;
        v2 = row.version;
      } else {
        // No older version exists — fall back to clicked vs running
        const running = allVersions[0];
        v1 = row.version;
        v2 = running && running !== row.version ? running : row.version;
      }
      navigate(
        `/profile-diff?profileId=${row.profileId}&v1=${v1}&v2=${v2}`,
      );
    } catch {
      message.error("Failed to load version list");
    }
  };

  const columns: ColumnDef<VersionRow>[] = [
    {
      header: "PROFILE",
      accessorKey: "profileName",
      cell: (info) => (
        <span className="font-medium text-gray-800 block truncate max-w-[220px]">
          {(info.getValue() as string) || "-"}
        </span>
      ),
    },
    {
      header: "VERSION",
      accessorKey: "version",
      cell: ({ row, getValue }) => {
        const v = getValue() as number;
        const isCurrent = row.original.current;
        return (
          <span className="inline-flex items-center gap-1">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-700">
              v{v}
            </span>
            {isCurrent && (
              <span className="text-xs font-medium text-green-700">
                (Current)
              </span>
            )}
          </span>
        );
      },
    },
    {
      header: "CHANGED BY",
      accessorKey: "createdBy",
      cell: (info) => (
        <span className="text-sm text-gray-700 block truncate max-w-[220px]">
          {(info.getValue() as string) || "-"}
        </span>
      ),
    },
    {
      header: "DATE",
      accessorKey: "createdAt",
      cell: (info) => (
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDate(info.getValue() as string)}
        </span>
      ),
    },
    {
      header: "REASON",
      accessorKey: "changeReason",
      cell: (info) => (
        <span className="text-sm text-gray-700 block truncate max-w-[280px]">
          {(info.getValue() as string) || "-"}
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="mb-5">
        <h1 className="page-title">Version History</h1>
        <p className="page-sub">
          Append-only profile version log per algorithm profile
        </p>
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
        onSearch={(v) => {
          setPageNo(1);
          setSearch(v);
        }}
        searchValue={search}
        filters={
          <div className="flex items-center gap-2 bg-[var(--surface2)] border border-[var(--border)] rounded-lg px-3 py-1">
            <span className="text-xs font-medium text-[var(--text2)] whitespace-nowrap">
              Profile:
            </span>
            <Select
              allowClear
              placeholder="All Profiles"
              variant="borderless"
              className="min-w-[160px]"
              options={profiles}
              value={profileFilter}
              onChange={(v) => {
                setProfileFilter(v as number | undefined);
                setPageNo(1);
              }}
            />
          </div>
        }
        actions={(row) => (
          <div className="flex gap-2">
            <Button
              size="small"
              onClick={() => {
                setViewRow(row);
                setViewOpen(true);
              }}
              style={{
                background: "#3b82f6",
                borderColor: "#3b82f6",
                color: "#fff",
              }}
            >
              View
            </Button>
            <Button size="small" onClick={() => goToDiff(row)}>
              Diff
            </Button>
            {!row.current && (
              <Button
                size="small"
                onClick={() => askRestore(row)}
                style={{
                  background: "#f97316",
                  borderColor: "#f97316",
                  color: "#fff",
                }}
              >
                Restore
              </Button>
            )}
          </div>
        )}
      />

      <Modal
        open={restoreOpen}
        onCancel={() => setRestoreOpen(false)}
        onOk={doRestore}
        title="Restore Version"
        okText="Restore"
        okButtonProps={{ danger: true }}
      >
        Restore profile <strong>{pending?.profileName}</strong> to{" "}
        <strong>v{pending?.version}</strong>? A new version will be created
        with the restored configuration.
      </Modal>

      <VersionDetailModal
        open={viewOpen}
        profileId={viewRow?.profileId}
        version={viewRow?.version}
        onClose={() => {
          setViewOpen(false);
          setViewRow(null);
        }}
      />
    </>
  );
};

export default VersionHistoryDetails;
