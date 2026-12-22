/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  EditPriorityModal.tsx file - popup used to change the priority of many service categories
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * EditPriorityModal.tsx — Bulk-edit general priority for service categories.
 *
 * antd Modal that loads active service categories via getEditPriorityData,
 * lets the user reassign each row's general priority from a Select, tracks the
 * dirty/changed count, and persists via updateServiceCategoryPriorities on save.
 * Errors surface through the api handler's toast.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Select, Spin, message } from "antd";
import { AdjustmentsVerticalIcon } from "@heroicons/react/24/outline";
import {
  getEditPriorityData,
  updateServiceCategoryPriorities,
} from "../../services/serviceCategoryApi";

type Row = {
  id: number;
  partner: string;
  orderType: string;
  categoryType: string;
  generalPriority: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

const PILL =
  "inline-flex px-2.5 py-0.5 text-xs font-medium rounded-full border bg-slate-50 text-slate-700 border-slate-200";

const normalizePriorityPart = (value: string) =>
  value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");

const EditPriorityModal = ({ open, onClose, onSuccess }: Props) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [original, setOriginal] = useState<Record<number, number>>({});
  const [priorityOptions, setPriorityOptions] = useState<number[]>([]);
  const errorToastCleanup = useRef<(() => void) | null>(null);

  const showErrorToast = (content: string) => {
    errorToastCleanup.current?.();
    const key = `edit-priority-error-${Date.now()}`;
    let active = true;
    let listenerTimer: number | undefined;

    message.error({ key, content, duration: 0 });

    const dismiss = () => {
      active = false;
      if (listenerTimer !== undefined) {
        window.clearTimeout(listenerTimer);
      }
      message.destroy(key);
      document.removeEventListener("click", dismiss, true);
      if (errorToastCleanup.current === dismiss) {
        errorToastCleanup.current = null;
      }
    };

    errorToastCleanup.current = dismiss;
    listenerTimer = window.setTimeout(() => {
      if (active) {
        document.addEventListener("click", dismiss, true);
      }
    }, 0);
  };

  useEffect(
    () => () => {
      errorToastCleanup.current?.();
    },
  );

  useEffect(() => {
  if (!open) return;

  (async () => {
    try {
      setLoading(true);

      const res = await getEditPriorityData();
      const payload = res?.data ?? res;

      const list: any[] = payload?.serviceCategoryList || [];
      const prios: number[] = payload?.generalPriorityList || [];

      // Display all data — active/inactive
      const mapped: Row[] = list.map((r) => ({
        id: r.id,
        partner: r.partnerOrderMapping?.partner?.name ?? "—",
        orderType:
          r.partnerOrderMapping?.sfdcOrder?.orderType ?? "—",
        categoryType:
          r.categoryType?.name ?? "—",
        generalPriority: r.generalPriority ?? 0,
      }));

      setRows(mapped);
      setPriorityOptions(prios);

      const orig: Record<number, number> = {};
      mapped.forEach((r) => {
        orig[r.id] = r.generalPriority;
      });

      setOriginal(orig);
    } catch {
      /* error toast handled by apiHandler */
    } finally {
      setLoading(false);
    }
  })();
}, [open]);

  const changedCount = useMemo(
    () =>
      rows.reduce(
        (n, r) => (original[r.id] !== r.generalPriority ? n + 1 : n),
        0,
      ),
    [rows, original],
  );

  const updatePriority = (id: number, value: number) =>
    setRows((cur) =>
      cur.map((r) => (r.id === id ? { ...r, generalPriority: value } : r)),
    );

  const duplicatePriorityGroups = useMemo(() => {
    const groups = new Map<string, Row[]>();

    rows.forEach((row) => {
      const key = [
        normalizePriorityPart(row.orderType),
        normalizePriorityPart(row.categoryType),
        row.generalPriority,
      ].join("|");
      const group = groups.get(key) ?? [];
      group.push(row);
      groups.set(key, group);
    });

    return [...groups.values()].filter((group) => group.length > 1);
  }, [rows]);

 const handleSave = async () => {
  if (changedCount === 0) {
    message.info("No changes to save");
    return;
  }

  if (duplicatePriorityGroups.length > 0) {
    const duplicate = duplicatePriorityGroups[0];
    const first = duplicate[0];
    showErrorToast(
      `Duplicate priority ${first.generalPriority} for Order Type "${first.orderType}" and Category "${first.categoryType}". Each combination must be unique.`,
    );
    return;
  }

 
  setSaving(true);
  try {
     const payload = rows.map((r) => ({
      id: r.id,
      generalPriority: r.generalPriority,
    }));

    const res: any = await updateServiceCategoryPriorities(payload);

    if (res?.status === "BAD_REQUEST") {
        message.error(res.message);
        return;
      }
      message.success(res.message || "Successfully updated");

      onSuccess?.();
      onClose();
    

    
  } catch (error) {
    showErrorToast("Failed to update priorities");
  } finally {
    setSaving(false);
  }
};

  const groupedRows = useMemo(() => {
  return rows.reduce<Record<string, Row[]>>((acc, row) => {
    const key = row.orderType || "Others";

    if (!acc[key]) {
      acc[key] = [];
    }

    acc[key].push(row);
    return acc;
  }, {});
}, [rows]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={820}
      centered
      destroyOnHidden
      title={null}
      className="oa-priority-modal"
    >
      {/* Header — matches app's blue/indigo primary style */}
      <div
        className="mb-4 rounded-md relative overflow-hidden"
        style={{
          background:
            "linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)",
          padding: "18px 22px",
          color: "#fff",
        }}
      >
        <div className="relative flex items-center gap-3">
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "rgba(255,255,255,0.18)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <AdjustmentsVerticalIcon style={{ width: 18, height: 18 }} />
          </div>
          <div className="min-w-0">
            <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>
              Edit Priority
            </div>
            <div
              style={{
                fontSize: 12,
                marginTop: 2,
                color: "rgba(255,255,255,0.85)",
              }}
            >
              Reorder service category routing priority
            </div>
          </div>
          {changedCount > 0 && (
            <span
              style={{
                marginLeft: "auto",
                padding: "2px 10px",
                fontSize: 11,
                fontWeight: 600,
                borderRadius: 999,
                background: "rgba(255,255,255,0.20)",
                border: "1px solid rgba(255,255,255,0.30)",
                color: "#fff",
              }}
            >
              {changedCount} unsaved
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Spin />
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center text-sm text-gray-500 py-10">
          No active service categories to reorder.
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 overflow-hidden">
          {/* Table header — neutral, matches app data tables */}
          <div className="grid grid-cols-[1.4fr_1fr_1fr_140px] gap-3 px-4 py-2.5 bg-[#f8fafc] text-[#64748b] text-[11px] font-semibold uppercase tracking-wider border-b border-gray-200">
            <div>Service Provider</div>
            <div>Order Type</div>
            <div>Category Type</div>
            <div className="text-center">General Priority</div>
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
            {Object.entries(groupedRows).map(([orderType, group]) => (
  <div key={orderType}>
    {/* Group Header */}
    <div className="sticky top-0 z-10 bg-slate-100 px-4 py-2 font-semibold text-slate-700 border-y">
      {orderType} ({group.length})
    </div>

    {group.map((r) => {
      const dirty = original[r.id] !== r.generalPriority;

      return (
        <div
          key={r.id}
          className={`grid grid-cols-[1.4fr_1fr_1fr_140px] gap-3 items-center px-4 py-2.5 ${
            dirty ? "bg-blue-50/50" : "hover:bg-gray-50"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            <span className="font-medium text-sm text-gray-800">
              {r.partner}
            </span>
          </div>

          <div>
            <span className={PILL}>{r.orderType}</span>
          </div>

          <div>
            <span className={PILL}>{r.categoryType}</span>
          </div>

          <div className="flex justify-center">
            <Select
              value={r.generalPriority}
              onChange={(v) => updatePriority(r.id, v)}
              className="w-full"
              options={priorityOptions.map((p) => ({
                label: String(p),
                value: p,
              }))}
            />
          </div>
        </div>
      );
    })}
  </div>
))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-end gap-2 mt-5">
        <button
          onClick={onClose}
          disabled={saving}
          className="px-5 py-2 rounded-md font-medium border border-gray-300 text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving || changedCount === 0}
          className="px-5 py-2 rounded-md font-semibold text-white shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: "linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)",
            boxShadow: "0 2px 6px rgba(37,99,235,0.25)",
          }}
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </Modal>
  );
};

export default EditPriorityModal;
