/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ProfileDiffViewerDetails.tsx file - screen that compares two versions of an algorithm profile
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, Select, Spin, message } from "antd";
import {
  compareVersions,
  getVersionsByProfile,
  getVersionProfilesDropdown,
} from "../services/algorithmVersionApi";

/**
 * ProfileDiffViewerDetails — side-by-side diff of an algorithm profile's
 * parameter sets between two versions.
 *
 * Loads the profile dropdown and a profile's version list, then compares two
 * selected versions (compareVersions) and renders the previous/current
 * parameter rows side by side.
 *
 *   GET /algorithmversion/:profileId
 *     → { data: { profileId, profileName, versions: [{ version, createdAt, current, ... }] } }
 *
 *   GET /algorithmversion/compare/:profileId/:v1/:v2
 *     → { data: {
 *         version, createdBy, createdAt, changeReason,
 *         algorithmeProfiles: {...},
 *         previous: [{ parameterId, parameterName, priority, weight }, ...],
 *         current:  [{ parameterId, parameterName, priority, weight }, ...]
 *     }}
 */

type Param = {
  parameterId: number;
  parameterName: string;
  priority: number;
  weight: number;
};

type RowType = "ADDED" | "REMOVED" | "CHANGED" | "UNCHANGED";

type DiffRow = {
  key: string;
  name: string;
  before?: Param;
  after?: Param;
  type: RowType;
};

type VersionMeta = {
  version: number;
  createdAt?: string;
  current?: boolean;
};

const formatDate = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

const buildDiff = (previous: Param[], current: Param[]): DiffRow[] => {
  const beforeMap = new Map<number, Param>();
  previous.forEach((p) => beforeMap.set(p.parameterId, p));
  const afterMap = new Map<number, Param>();
  current.forEach((p) => afterMap.set(p.parameterId, p));

  const allIds = Array.from(
    new Set([...beforeMap.keys(), ...afterMap.keys()]),
  );

  return allIds.map((id) => {
    const before = beforeMap.get(id);
    const after = afterMap.get(id);
    let type: RowType = "UNCHANGED";
    if (before && !after) type = "REMOVED";
    else if (!before && after) type = "ADDED";
    else if (
      before &&
      after &&
      (before.weight !== after.weight || before.priority !== after.priority)
    )
      type = "CHANGED";

    return {
      key: String(id),
      name: (after ?? before)!.parameterName,
      before,
      after,
      type,
    };
  });
};

const ProfileDiffViewerDetails = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [profiles, setProfiles] = useState<any[]>([]);
  const [profileId, setProfileId] = useState<number | undefined>(() => {
    const p = searchParams.get("profileId");
    return p ? Number(p) : undefined;
  });

  const [versionsMeta, setVersionsMeta] = useState<VersionMeta[]>([]);
  const [v1, setV1] = useState<number | undefined>();
  const [v2, setV2] = useState<number | undefined>();

  const [diff, setDiff] = useState<DiffRow[]>([]);
  const [compareMeta, setCompareMeta] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Preserve the values pulled from the URL so the versions-loaded effect can
  // honor them once instead of using its default (newest, second-newest) pick.
  const presetRef = useRef<{ v1?: number; v2?: number } | null>(
    searchParams.get("v1") || searchParams.get("v2")
      ? {
          v1: searchParams.get("v1") ? Number(searchParams.get("v1")) : undefined,
          v2: searchParams.get("v2") ? Number(searchParams.get("v2")) : undefined,
        }
      : null,
  );
  const autoCompareRef = useRef(!!presetRef.current);

  /* ============ Profile dropdown ============ */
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

  /* ============ On profile change → fetch versions ============ */
  useEffect(() => {
    setV1(undefined);
    setV2(undefined);
    setVersionsMeta([]);
    setDiff([]);
    setCompareMeta(null);
    if (!profileId) return;
    (async () => {
      try {
        const res = await getVersionsByProfile(profileId);
        const payload = res?.data?.data ?? res?.data ?? res;
        const versionList: any[] = payload?.versions || [];
        const metas: VersionMeta[] = versionList
          .map((v: any) => ({
            version: v.version,
            createdAt: v.createdAt,
            current: !!v.current,
          }))
          .sort((a, b) => b.version - a.version);
        setVersionsMeta(metas);

        // Honor URL preset once if it points to versions that actually exist.
        const preset = presetRef.current;
        const available = new Set(metas.map((m) => m.version));
        if (
          preset &&
          preset.v1 &&
          preset.v2 &&
          available.has(preset.v1) &&
          available.has(preset.v2)
        ) {
          setV1(preset.v1);
          setV2(preset.v2);
          presetRef.current = null; // consume
        } else if (metas.length >= 2) {
          setV2(metas[0].version);
          setV1(metas[1].version);
        } else if (metas.length === 1) {
          setV2(metas[0].version);
        }
      } catch {
        /* silent */
      }
    })();
  }, [profileId]);

  const versionLookup = useMemo(() => {
    const map = new Map<number, VersionMeta>();
    versionsMeta.forEach((m) => map.set(m.version, m));
    return map;
  }, [versionsMeta]);

  const labelFor = (n?: number) => {
    if (!n) return "";
    const meta = versionLookup.get(n);
    const tag = meta?.current ? `v${n} (current)` : `v${n}`;
    return meta?.createdAt ? `${tag} — ${formatDate(meta.createdAt)}` : tag;
  };

  const handleCompare = async () => {
    if (!profileId || !v1 || !v2) {
      message.error("Pick a profile and two versions");
      return;
    }
    if (v1 === v2) {
      message.warning("Pick two different versions");
      return;
    }
    try {
      setLoading(true);
      const res = await compareVersions(profileId, v1, v2);
      const payload = res?.data?.data ?? res?.data ?? res;
      const previous: Param[] = payload?.previous || [];
      const current: Param[] = payload?.current || [];
      setDiff(buildDiff(previous, current));
      setCompareMeta(payload);
    } catch {
      message.error("Compare failed");
    } finally {
      setLoading(false);
    }
  };

  /* Auto-compare when arriving via the Diff button (URL params). */
  useEffect(() => {
    if (!autoCompareRef.current) return;
    if (!profileId || !v1 || !v2) return;
    autoCompareRef.current = false;
    handleCompare();
    // Clear the URL params so a manual change doesn't snap back to them.
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, v1, v2]);

  const leftCellClass = (t: RowType) => {
    if (t === "REMOVED") return "bg-rose-50 text-rose-700";
    if (t === "CHANGED") return "bg-orange-50 text-orange-800";
    return "bg-white text-gray-800";
  };
  const rightCellClass = (t: RowType) => {
    if (t === "ADDED") return "bg-emerald-50 text-emerald-700";
    if (t === "CHANGED") return "bg-orange-50 text-orange-800";
    return "bg-white text-gray-800";
  };

  const fmtParam = (p?: Param) =>
    p ? `${p.parameterName} weight: ${p.weight}%` : "";

  const showResult = diff.length > 0 || compareMeta;

  return (
    <>
      <div className="mb-5">
        <h1 className="page-title">Profile Diff Viewer</h1>
        <p className="page-sub">Side-by-side comparison of profile versions</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block mb-1">Profile</label>
            <Select
              className="w-full"
              value={profileId}
              onChange={setProfileId}
              options={profiles}
              placeholder="Select profile"
              showSearch
              optionFilterProp="label"
            />
          </div>
          <div>
            <label className="block mb-1">Version A (older)</label>
            <Select
              className="w-full"
              value={v1}
              onChange={setV1}
              placeholder="Select version"
              options={versionsMeta.map((m) => ({
                label: m.current ? `v${m.version} (current)` : `v${m.version}`,
                value: m.version,
              }))}
            />
          </div>
          <div>
            <label className="block mb-1">Version B (newer)</label>
            <Select
              className="w-full"
              value={v2}
              onChange={setV2}
              placeholder="Select version"
              options={versionsMeta.map((m) => ({
                label: m.current ? `v${m.version} (current)` : `v${m.version}`,
                value: m.version,
              }))}
            />
          </div>
        </div>
        <div className="mt-3">
          <Button type="primary" loading={loading} onClick={handleCompare}>
            Compare Versions
          </Button>
        </div>
      </div>

      {showResult && (
        <div>
          {/* Version header pills */}
          <div className="grid grid-cols-2 gap-2 mb-2 text-sm">
            <div className="px-4 py-2 bg-gray-50 rounded-md text-gray-700">
              {labelFor(v1)}
            </div>
            <div className="px-4 py-2 bg-gray-50 rounded-md text-gray-700">
              {labelFor(v2)}
            </div>
          </div>

          {/* Diff rows */}
          {diff.length === 0 ? (
            <div className="text-sm text-gray-500 text-center py-6">
              No parameter differences between these versions.
            </div>
          ) : (
            diff.map((d) => (
              <div
                key={d.key}
                className="grid grid-cols-2 gap-2 mb-1 font-mono text-sm"
              >
                <div className={`px-4 py-2 rounded-md ${leftCellClass(d.type)}`}>
                  {fmtParam(d.before)}
                </div>
                <div
                  className={`px-4 py-2 rounded-md ${rightCellClass(d.type)}`}
                >
                  {fmtParam(d.after)}
                </div>
              </div>
            ))
          )}

          {/* Legend */}
          <div className="flex gap-2 mt-3 text-xs">
            <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-700">
              ● Added
            </span>
            <span className="px-2 py-1 rounded bg-rose-50 text-rose-700">
              ● Removed
            </span>
            <span className="px-2 py-1 rounded bg-orange-50 text-orange-700">
              ● Changed
            </span>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex justify-center mt-4">
          <Spin />
        </div>
      )}
    </>
  );
};

export default ProfileDiffViewerDetails;
