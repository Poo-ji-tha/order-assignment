/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  VersionDetailModal.tsx file - read-only popup that shows one saved algorithm profile version
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * VersionDetailModal.tsx — Read-only detail view for an algorithm profile version.
 *
 * antd Modal that fetches a specific profile version via getProfileVersion
 * (by profileId + version) and renders its metadata, profile block, and
 * weighted parameter list. Flags the currently running version as "Current".
 * Includes local MetaCard/KeyValue presentational helpers.
 */
import { useEffect, useState } from "react";
import { Modal, Spin } from "antd";
import {
  ClockIcon,
  UserCircleIcon,
  PencilSquareIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/outline";
import { getProfileVersion } from "../../services/algorithmVersionApi";

type Param = {
  parameterId: number;
  parameterName: string;
  priority: number;
  weight: number;
};

type Props = {
  open: boolean;
  profileId?: number;
  version?: number;
  onClose: () => void;
};

const formatDateTime = (iso?: string) => {
  if (!iso) return "—";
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

const VersionDetailModal = ({ open, profileId, version, onClose }: Props) => {
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  useEffect(() => {
    if (!open || !profileId || !version) return;
    setDetail(null);
    (async () => {
      try {
        setLoading(true);
        const res = await getProfileVersion(profileId, version);
        const payload = res?.data?.data ?? res?.data ?? res;
        setDetail(payload);
      } catch {
        /* apiHandler toast */
      } finally {
        setLoading(false);
      }
    })();
  }, [open, profileId, version]);

  const profile = detail?.algorithmeProfiles;
  const parameters: Param[] = detail?.parameters || [];
  const isCurrent =
    profile?.runningVersion != null && profile.runningVersion === detail?.version;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      destroyOnHidden
      title={null}
    >
      {/* Gradient header */}
      <div
        className="mb-4 relative overflow-hidden rounded-md"
        style={{
          background:
            "linear-gradient(90deg, #0ea5e9 0%, #6366f1 50%, #8b5cf6 100%)",
          color: "#fff",
          padding: "20px 24px",
        }}
      >
        <div
          style={{
            position: "absolute",
            right: -24,
            top: -24,
            height: 96,
            width: 96,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.15)",
            filter: "blur(28px)",
          }}
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            position: "relative",
          }}
        >
          <span style={{ fontSize: 24 }}>📜</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                lineHeight: 1.2,
                color: "#fff",
              }}
            >
              Version Details
            </div>
            <div
              style={{
                fontSize: 12,
                marginTop: 2,
                color: "rgba(255,255,255,0.9)",
              }}
            >
              {profile?.name
                ? `${profile.name} · v${detail?.version ?? version ?? "—"}`
                : `Version ${detail?.version ?? version ?? "—"}`}
            </div>
          </div>
          {detail && (
            <span
              style={{
                padding: "3px 10px",
                fontSize: 11,
                fontWeight: 700,
                borderRadius: 999,
                background: "rgba(255,255,255,0.25)",
                backdropFilter: "blur(4px)",
                color: "#fff",
                textTransform: "uppercase",
                letterSpacing: 0.5,
              }}
            >
              {isCurrent ? "Current" : `v${detail.version}`}
            </span>
          )}
        </div>
      </div>

      {loading || !detail ? (
        <div className="flex justify-center py-12">
          <Spin />
        </div>
      ) : (
        <div className="space-y-4">
          {/* META */}
          <div className="grid grid-cols-2 gap-3">
            <MetaCard
              icon={<UserCircleIcon className="h-4 w-4" />}
              label="Changed by"
              value={detail.createdBy}
            />
            <MetaCard
              icon={<ClockIcon className="h-4 w-4" />}
              label="Changed at"
              value={formatDateTime(detail.createdAt)}
            />
            <div className="col-span-2">
              <MetaCard
                icon={<PencilSquareIcon className="h-4 w-4" />}
                label="Change reason"
                value={detail.changeReason || "—"}
              />
            </div>
          </div>

          {/* PROFILE BLOCK */}
          {profile && (
            <div className="rounded-lg border border-gray-200 overflow-hidden">
              <div className="px-4 py-2 bg-gradient-to-r from-slate-800 to-slate-700 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                <CheckBadgeIcon className="h-4 w-4" />
                Algorithm Profile
                {profile.default && (
                  <span className="ml-auto px-2 py-0.5 text-[10px] rounded-full bg-emerald-500/90 text-white normal-case tracking-normal">
                    Default
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 p-4 text-sm">
                <KeyValue label="Name" value={profile.name} />
                <KeyValue
                  label="Order Type"
                  value={profile.orderType?.orderType}
                />
                <KeyValue
                  label="Running Version"
                  value={`v${profile.runningVersion ?? "—"}`}
                  mono
                />
                <KeyValue
                  label="Status"
                  value={
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                        profile.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {profile.active ? "Active" : "Inactive"}
                    </span>
                  }
                />
                <div className="col-span-2">
                  <KeyValue
                    label="Description"
                    value={profile.description || "—"}
                  />
                </div>
              </div>
            </div>
          )}

          {/* PARAMETERS */}
          <div className="rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-4 py-2 bg-gradient-to-r from-slate-800 to-slate-700 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
              <span>⚖️</span>
              Parameters
              <span className="ml-auto opacity-80 normal-case tracking-normal">
                {parameters.length} item{parameters.length === 1 ? "" : "s"}
              </span>
            </div>
            {parameters.length === 0 ? (
              <div className="text-sm text-gray-500 text-center py-6">
                No parameters configured for this version.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {parameters.map((p) => (
                  <div
                    key={p.parameterId}
                    className="grid grid-cols-[1.4fr_80px_1fr_60px] items-center gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-indigo-500 shrink-0" />
                      <span className="font-medium text-sm text-gray-800 truncate">
                        {p.parameterName}
                      </span>
                    </div>
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium text-center whitespace-nowrap">
                      Priority {p.priority}
                    </span>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min(100, p.weight)}%`,
                          background:
                            "linear-gradient(90deg, #2563eb, #1d4ed8)",
                        }}
                      />
                    </div>
                    <span className="font-mono text-xs font-semibold text-gray-700 text-right">
                      {p.weight}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex justify-end mt-5">
        <button
          onClick={onClose}
          className="px-5 py-2 rounded-md font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Close
        </button>
      </div>
    </Modal>
  );
};

const MetaCard = ({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) => (
  <div className="rounded-lg border border-gray-200 px-3 py-2 bg-gray-50/40">
    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 uppercase tracking-wide">
      {icon}
      {label}
    </div>
    <div className="text-sm text-gray-800 mt-0.5 break-words">{value}</div>
  </div>
);

const KeyValue = ({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) => (
  <div>
    <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
      {label}
    </div>
    <div
      className={`text-sm text-gray-800 mt-0.5 ${mono ? "font-mono" : ""}`}
    >
      {value || "—"}
    </div>
  </div>
);

export default VersionDetailModal;
