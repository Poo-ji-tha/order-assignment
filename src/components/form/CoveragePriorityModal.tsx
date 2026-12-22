/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CoveragePriorityModal.tsx file - popup that shows and edits hub priorities for one postal code
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * CoveragePriorityModal.tsx — View & manage priorities for every hub covering
 * a given postal code, grouped by order type (Installation, Repair,
 * Replacement, etc.). Each group is visually separated/highlighted. Existing
 * rows' priority can be edited inline; new hub/order-type/category coverage
 * can be added via the "+ Add Priority" form at the bottom of each group or
 * a standalone add-row control.
 */
import { useEffect, useMemo, useState } from "react";
import { Modal, InputNumber, Button, message, Spin, Checkbox } from "antd";

import {
  getCoverageByPostalCode,
 bulkUpdateCoverage
} from "../../services/coverageApi";
import type { Coverage } from "../../data/coverageData";

interface CoverageRow {
  hubCoverageId: number;
  serviceProviderHubId: number;
  postalCodeId: number | null;
  postalCode: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  serviceProviderName: string | null;
  hubName: string | null;
  hubAddress: string | null;
  hubPostalCode: string | null;
  orderTypeId: number;
  orderTypeName: string;
  serviceCategoryId: number;
  categoryName: string;
  priority: number;
  active: boolean;
}




type Props = {
  open: boolean;
  coverage: Coverage | null;
  onClose: () => void;
  onSaved: () => void;
};

const toArray = (res: any): any[] => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res?.data?.content)) return res.data.content;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res.content)) return res.content;
  return [];
};

// Visual identity per order type — extend as new order types appear.
// Falls back to a neutral slate style for anything unmapped.
const GROUP_STYLES: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  Installation: { bg: "rgba(37,99,235,0.06)", border: "rgba(37,99,235,0.25)", text: "#1D4ED8", dot: "#2563EB" },
  Repair: { bg: "rgba(217,119,6,0.06)", border: "rgba(217,119,6,0.25)", text: "#B45309", dot: "#D97706" },
  Replacement: { bg: "rgba(5,150,105,0.06)", border: "rgba(5,150,105,0.25)", text: "#047857", dot: "#059669" },
};
const DEFAULT_GROUP_STYLE = { bg: "rgba(100,116,139,0.06)", border: "rgba(100,116,139,0.2)", text: "#475569", dot: "#64748B" };

const HEAD =
  "px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider align-bottom text-[var(--text3)]";
const CELL = "px-3 py-2.5 text-sm align-middle text-[var(--text2)] break-words";

const CoveragePriorityModal = ({ open, coverage, onClose, onSaved }: Props) => {
  const [rows, setRows] = useState<CoverageRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Local edits to existing rows, keyed by hubCoverageId — lets the user
  // change a value without saving on every keystroke.
  const [pendingPriority, setPendingPriority] = useState<Record<number, number | null>>({});
const [pendingActive, setPendingActive] = useState<Record<number, boolean>>({});
  // Add-new-priority form state, per order-type group.
  

  const postalCode = coverage?.postalCode ?? "";

  useEffect(() => {
    if (!open || !postalCode) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await getCoverageByPostalCode(postalCode);
        const list = toArray(res);
        if (!cancelled) setRows(list as CoverageRow[]);
      } catch {
        message.error("Failed to load coverage details");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, postalCode]);

  useEffect(() => {
    if (!open) {
      // Reset all local edit/add state whenever the modal closes.
      setPendingPriority({});
     
   
      
    }
  }, [open]);

  

  // Group rows by orderTypeName, sorted by category priority within each group.
  const groups = useMemo(() => {
    const map = new Map<string, CoverageRow[]>();
    rows.forEach((r) => {
      const key = r.orderTypeName || "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    });
    return [...map.entries()].map(([orderTypeName, groupRows]) => ({
      orderTypeName,
      rows: [...groupRows].sort((a, b) => a.priority - b.priority),
    }));
  }, [rows]);

  
const handleSaveAll = async () => {
  // Merge edited values with existing values
  const updatedRows = rows.map((row) => ({
    ...row,
    priority:
      pendingPriority[row.hubCoverageId] !== undefined
        ? pendingPriority[row.hubCoverageId]!
        : row.priority,

    active:
      pendingActive[row.hubCoverageId] !== undefined
        ? pendingActive[row.hubCoverageId]
        : row.active,
  }));

  // Group by Order Type + Category
  const grouped = updatedRows.reduce((acc, row) => {
    const key = `${row.orderTypeId}_${row.categoryName}`;

    if (!acc[key]) {
      acc[key] = [];
    }

    acc[key].push(row);
    return acc;
  }, {} as Record<string, CoverageRow[]>);

  // -----------------------
  // Validation
  // -----------------------
  for (const categoryRows of Object.values(grouped)) {
    const activeRows = categoryRows.filter((row) => row.active);

    const maxPriority = categoryRows.length;

    for (const row of activeRows) {
      if (
        row.priority == null ||
        !Number.isInteger(row.priority) ||
        row.priority < 1
      ) {
        message.error(
          `Order Type "${row.orderTypeName}" - Category "${row.categoryName}": Priority must be a whole number greater than 0.`
        );
        return;
      }

      if (row.priority > maxPriority) {
        message.error(
          `Order Type "${row.orderTypeName}" - Category "${row.categoryName}": Maximum priority allowed is ${maxPriority}.`
        );
        return;
      }
    }

    const priorities = activeRows.map((r) => r.priority);

    if (new Set(priorities).size !== priorities.length) {
      message.error(
        `Order Type "${activeRows[0].orderTypeName}" - Category "${activeRows[0].categoryName}": Duplicate priorities are not allowed.`
      );
      return;
    }
  }

  // -----------------------
  // No Changes?
  // -----------------------
  if (
    Object.keys(pendingPriority).length === 0 &&
    Object.keys(pendingActive).length === 0
  ) {
    message.info("No changes to save");
    return;
  }

  

  const payload = updatedRows.map((row) => ({
  hubCoverageId: row.hubCoverageId,
  priority: row.priority,
  active: row.active,
}));
    try {
      const res = await bulkUpdateCoverage(payload);

      if(res.status === "OK" || res.status === "200" || res.status === 200 || res.status === "ok"){
        message.success(res.message);
      }else{
        message.error(res.message);
      }
      

      setPendingPriority({});
      setPendingActive({});

      const refreshed = await getCoverageByPostalCode(postalCode);
      setRows(toArray(refreshed) as CoverageRow[]);

      // 2. Make sure onSaved() in the parent doesn't also call message.success()!
      onSaved();
      onClose();
    } catch (error: any) {
      // Fixed typo: 'errror' -> 'error'
      // Handle string, object, or fallback error messages gracefully
      const errorMsg =
        typeof error === "string"
          ? error
          : error?.response?.data?.message || error?.message || "Failed to save coverage";

      message.error(errorMsg);
    }
};
  return (
    <Modal
      open={open}
      onCancel={() => onClose()}
      footer={null}
      width={1100}
      centered
      destroyOnHidden
      title={null}
      className="oa-batch-modal"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
        <span
          className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-base"
          style={{ background: "rgba(37,99,235,0.1)" }}
        >
          🎯
        </span>
        <div className="min-w-0">
          <div className="text-base font-semibold text-[var(--text)]">Coverage Priorities</div>
          <div className="text-xs text-[var(--text3)]">
            Postal code <span className="font-medium text-[var(--text2)]">{postalCode || "—"}</span>
            {coverage?.city ? ` · ${coverage.city}` : ""}
            {coverage?.state ? `, ${coverage.state}` : ""}
          </div>
        </div>
      </div>

      <div className="px-5 py-5 space-y-5">
        {loading ? (
          <div className="flex justify-center py-10">
            <Spin />
          </div>
        ) : groups.length === 0 ? (
          <p className="py-6 text-sm text-center text-gray-400">No coverage entries found for this postal code.</p>
        ) : (
          groups.map((group) => {
            const style = GROUP_STYLES[group.orderTypeName] ?? DEFAULT_GROUP_STYLE;
           
            return (
              <div
                key={group.orderTypeName}
                className="overflow-hidden border rounded-xl"
                style={{ borderColor: style.border }}
              >
                {/* Group header — visually highlighted per order type */}
                <div
                  className="flex items-center justify-between px-4 py-2.5"
                  style={{ background: style.bg, borderBottom: `1px solid ${style.border}` }}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: style.dot }} />
                    <span className="text-sm font-bold" style={{ color: style.text }}>
                      {group.orderTypeName} Coverage
                    </span>
                    <span className="text-xs text-[var(--text3)]">({group.rows.length})</span>
                  </div>
                  {/* <Button size="small" onClick={() => (isAdding ? closeAddForm() : openAddForm(group.orderTypeName))}>
                    {isAdding ? "Cancel" : "+ Add Priority"}
                  </Button> */}
                </div>

                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr style={{ background: "var(--surface2)", borderBottom: "1px solid var(--border)" }}>
                      <th className={HEAD}>Partner</th>
                      <th className={HEAD}>Hub Name</th>
                      <th className={HEAD}>Order Type</th>
                      <th className={HEAD}>Category</th>
                      <th className={HEAD}>Priority</th>
                      <th className={HEAD}>Active</th>
                      
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((r, i) => {
                    
                      const currentValue =
                        pendingPriority[r.hubCoverageId] !== undefined
                          ? pendingPriority[r.hubCoverageId]
                          : r.priority;
                      
                      return (
                        <tr
                          key={r.hubCoverageId}
                          style={{
                            background: i % 2 ? "var(--surface2)" : "var(--surface)",
                            borderTop: "1px solid var(--border)",
                          }}
                        >
                          <td className={CELL}>{r.serviceProviderName ?? "—"}</td>
                          <td className={CELL}>{r.hubName ?? "—"}</td>
                          <td className={CELL}>{r.orderTypeName ?? "—"}</td>
                          <td className={CELL}>{r.categoryName ?? "—"}</td>
                          <td className={CELL}>
                            <InputNumber
                              min={1}
                              precision={0}
                              className="w-20"
                              value={currentValue ?? undefined}
                              placeholder="Priority"
                              onChange={(value) =>
                                  setPendingPriority((prev) => ({
                                    ...prev,
                                    [r.hubCoverageId]: value == null ? null : Number(value),
                                  }))
                                }
                              /></td>
                          <td className={CELL}>
                            <Checkbox
                            checked={
                              pendingActive[r.hubCoverageId] !== undefined
                                ? pendingActive[r.hubCoverageId]
                                : r.active
                            }
                            onChange={(e) =>
                              setPendingActive((prev) => ({
                                ...prev,
                                [r.hubCoverageId]: e.target.checked,
                              }))
                            }
                          />
                          </td>
                          
                        </tr>
                      );
                    })}

                  </tbody>
                </table>
              </div>
            );
          })
        )}
      </div>

      <div
        className="flex justify-end gap-3 px-5 py-4"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <Button onClick={onClose}>Close</Button>

        <Button
          type="primary"
          onClick={handleSaveAll}
          disabled={
              Object.keys(pendingPriority).length === 0 &&
              Object.keys(pendingActive).length === 0
            }
          >
          Save
        </Button>
      </div>
    </Modal>
  );
};

export default CoveragePriorityModal;