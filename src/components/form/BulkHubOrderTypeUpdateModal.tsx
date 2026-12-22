/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  BulkHubOrderTypeUpdateModal.tsx file - popup used to edit many hub / order type rows at once
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * BulkHubOrderTypeUpdateModal.tsx — edit a whole partner's hub / order-type
 * grid in one go.
 *
 * The user picks a 3PL partner and the popup builds a matrix: one row per hub,
 * one column group per order type. Each cell holds an Active tick box and the
 * minimum and maximum capacity for that hub / order-type pair. Optional Order
 * Type and Hub filters narrow the matrix down when a partner has many hubs.
 * One Save writes every changed cell back together.
 */
import { useEffect, useMemo, useState } from "react";
import { Modal, Select, Table, Checkbox, InputNumber, Button, message, Empty, Spin } from "antd";
import type { ColumnsType } from "antd/es/table";
import { getHubOrderTypeGrid, bulkSaveHubOrderType } from "../../services/hubOrderTypeMappingApi";

/** One choice in a dropdown: what the user sees, and the id we send back. */
type Option = { label: string; value: number };

/* ---------------------------------------------------------------------------
 * The backend returns the grid as a list of hubs, each holding a flat list of
 * cells (GridRow / GridCell). The popup reshapes that into MatrixRow, where
 * the cells are keyed by order-type id, because that is what a table with one
 * column group per order type needs.
 * ------------------------------------------------------------------------- */

/** One hub / order-type cell exactly as the server sends it. */
type GridCell = {
  id: number | null; // null when this combination has never been saved
  partnerOrderMappingId: number;
  orderTypeId: number;
  orderTypeName: string;
  active: boolean;
  minCapacity: number | null;
  maxCapacity: number | null;
};

/** One hub with all of its cells, as the server sends it. */
type GridRow = {
  hubId: number;
  hubName: string;
  partnerId: number;
  partnerName: string;
  cells: GridCell[];
};

/** The same cell once it is in the popup and can be edited. */
type EditableCell = {
  cellId: number | null;
  partnerOrderMappingId: number;
  active: boolean;
  minCapacity: number | null;
  maxCapacity: number | null;
};

/** One table row: a hub, plus its cells looked up by order-type id. */
type MatrixRow = {
  hubId: number;
  hubName: string;
  cellsByOrderType: Record<number, EditableCell>;
};

/** Props of the bulk hub / order-type update popup. */
interface Props {
  open: boolean; // whether the popup is on screen
  onClose: () => void; // called when the user cancels
  onSaved: () => void; // called after a successful save, so the page reloads
  partners: Option[]; // partner dropdown options
}

/**
 * BulkUpdateModal
 * ---------------
 * Popup that loads one partner's whole hub x order-type matrix and saves every
 * changed cell in a single request.
 *
 * @param open     whether the popup is showing.
 * @param onClose  handler for Cancel.
 * @param onSaved  handler called once the save succeeds.
 * @param partners options for the partner dropdown.
 * @returns the bulk update popup.
 */
const BulkUpdateModal = ({ open, onClose, onSaved, partners }: Props) => {
  const [partnerId, setPartnerId] = useState<number | null>(null); // chosen partner
  const [orderTypes, setOrderTypes] = useState<Option[]>([]); // column groups
  const [rows, setRows] = useState<MatrixRow[]>([]); // the editable matrix
  const [loaded, setLoaded] = useState(false); // a matrix has been fetched

  // New: cascading filters shown in the same row as Partner.
  const [selectedOrderTypeId, setSelectedOrderTypeId] = useState<number | null>(null);
  const [selectedHubId, setSelectedHubId] = useState<number | null>(null);

  const [loadingGrid, setLoadingGrid] = useState(false); // matrix is loading
  const [saving, setSaving] = useState(false); // save is in flight

  // Shown in the popup heading so the user can see which partner they are on.
  const selectedPartnerLabel = partners.find((p) => p.value === partnerId)?.label ?? "";

  // Clear everything when the popup closes, so it opens fresh next time.
  useEffect(() => {
    if (!open) {
      setPartnerId(null);
      setOrderTypes([]);
      setRows([]);
      setLoaded(false);
      setSelectedOrderTypeId(null);
      setSelectedHubId(null);
    }
  }, [open]);

  /**
   * handlePartnerChange
   * -------------------
   * ============ partner selected -> load grid, build the full matrix ============
   * Fetches the partner's grid, works out the column groups from the order
   * types present in the data, and reshapes the rows into the matrix form the
   * table needs.
   *
   * @param value database id of the partner the user picked.
   * @returns nothing; failures are reported with a pop-up message.
   */
  const handlePartnerChange = async (value: number) => {
    // Start from a clean slate - the old partner's data no longer applies.
    setPartnerId(value);
    setRows([]);
    setLoaded(false);
    setSelectedOrderTypeId(null);
    setSelectedHubId(null);

    try {
      setLoadingGrid(true);
      const res = await getHubOrderTypeGrid(value);
      const list: GridRow[] = res?.data ?? [];

      // Step 1 - collect every distinct order type across all the hubs. These
      // become the column groups, so the table adapts to whatever data arrives.
      const typeMap = new Map<number, string>();
      list.forEach((row) => {
        row.cells?.forEach((c) => {
          if (!typeMap.has(c.orderTypeId)) {
            typeMap.set(c.orderTypeId, c.orderTypeName);
          }
        });
      });

      const typeOptions: Option[] = Array.from(typeMap.entries()).map(
        ([id, name]) => ({ label: name, value: id }),
      );
      setOrderTypes(typeOptions);

      // Step 2 - turn each hub's flat cell list into a lookup keyed by order
      // type, so the table can find a cell by column in one step.
      const matrix: MatrixRow[] = list.map((row) => {
        const cellsByOrderType: Record<number, EditableCell> = {};
        row.cells?.forEach((c) => {
          cellsByOrderType[c.orderTypeId] = {
            cellId: c.id,
            partnerOrderMappingId: c.partnerOrderMappingId,
            // Treat missing values as off / zero so the inputs are never blank.
            active: c.active ?? false,
            minCapacity: c.minCapacity ?? 0,
            maxCapacity: c.maxCapacity ?? 0,
          };
        });
        return { hubId: row.hubId, hubName: row.hubName, cellsByOrderType };
      });

      setRows(matrix);
      setLoaded(true);
    } catch (err: any) {
      message.error(err?.response?.data?.message ?? "Failed to load partner data");
    } finally {
      setLoadingGrid(false);
    }
  };

  /**
   * handleOrderTypeFilterChange
   * ---------------------------
   * ============ Order Type selected -> reset Hub filter, since the hub
   * options list is scoped to whichever order type is chosen ============
   *
   * @param value the order type to filter by, or null to clear the filter.
   * @returns nothing.
   */
  const handleOrderTypeFilterChange = (value: number | null) => {
    setSelectedOrderTypeId(value);
    // The previously chosen hub may not handle this order type, so clear it.
    setSelectedHubId(null);
  };

  /**
   * handleHubFilterChange
   * ---------------------
   * Narrows the matrix to a single hub.
   *
   * @param value the hub to filter by, or null to show them all.
   * @returns nothing.
   */
  const handleHubFilterChange = (value: number | null) => {
    setSelectedHubId(value);
  };

  // Hub Name options — only hubs that actually have a cell for the selected
  // Order Type. If no Order Type is chosen yet, show every hub for the partner.
  const hubOptions: Option[] = useMemo(() => {
    const source = selectedOrderTypeId
      ? rows.filter((r) => !!r.cellsByOrderType[selectedOrderTypeId])
      : rows;
    return source.map((r) => ({ label: r.hubName, value: r.hubId }));
  }, [rows, selectedOrderTypeId]);

  // Rows/order-types actually rendered in the table, narrowed by whichever
  // filters are currently set.
  /* Which column groups to draw - just one when the Order Type filter is set. */
  const visibleOrderTypes = useMemo(
    () => (selectedOrderTypeId ? orderTypes.filter((ot) => ot.value === selectedOrderTypeId) : orderTypes),
    [orderTypes, selectedOrderTypeId],
  );

  /* Which rows to draw - just one when the Hub filter is set. */
  const visibleRows = useMemo(
    () => (selectedHubId ? rows.filter((r) => r.hubId === selectedHubId) : rows),
    [rows, selectedHubId],
  );

  /**
   * updateCell
   * ----------
   * Applies an edit to one cell of the matrix, leaving every other cell alone.
   *
   * Note that it edits `rows`, not `visibleRows`, so changes made under a
   * filter are still saved once the filter is cleared.
   *
   * @param hubId       the row being edited.
   * @param orderTypeId the column being edited.
   * @param patch       the fields that changed and their new values.
   * @returns nothing.
   */
  const updateCell = (
    hubId: number,
    orderTypeId: number,
    patch: Partial<EditableCell>,
  ) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.hubId !== hubId) return row; // not this hub
        const existing = row.cellsByOrderType[orderTypeId];
        if (!existing) return row; // this hub has no such cell
        return {
          ...row,
          cellsByOrderType: {
            ...row.cellsByOrderType,
            [orderTypeId]: { ...existing, ...patch },
          },
        };
      }),
    );
  };

  /**
   * toggleAllForOrderType
   * ---------------------
   * Switches one whole column on or off, from the tick box in that order
   * type's Active header. Hubs with no cell for that order type are skipped.
   *
   * @param orderTypeId the column to switch.
   * @param checked     true to activate the column, false to deactivate it.
   * @returns nothing.
   */
  const toggleAllForOrderType = (orderTypeId: number, checked: boolean) => {
    setRows((prev) =>
      prev.map((row) => {
        const existing = row.cellsByOrderType[orderTypeId];
        if (!existing) return row; // this hub has no such cell
        return {
          ...row,
          cellsByOrderType: {
            ...row.cellsByOrderType,
            [orderTypeId]: { ...existing, active: checked },
          },
        };
      }),
    );
  };

  /**
   * handleSave
   * ----------
   * Flattens the matrix back into the list of rows the endpoint expects and
   * saves them all in one call.
   *
   * @returns nothing; failures are reported with a pop-up message.
   */
  const handleSave = async () => {
    try {
      setSaving(true);

      // Walk every hub and every one of its cells, building one payload row
      // per hub / order-type pair.
      const payload: any[] = [];
      rows.forEach((row) => {
        Object.entries(row.cellsByOrderType).forEach(([, cell]) => {
          payload.push({
            id: cell.cellId, // null for a combination saved for the first time
            hub: { id: row.hubId },
            partnerOrderMapping: { id: cell.partnerOrderMappingId },
            active: cell.active,
            minCapacity: cell.minCapacity ?? 0,
            maxCapacity: cell.maxCapacity ?? 0,
          });
        });
      });

      const res = await bulkSaveHubOrderType(payload);

      // This endpoint reports validation failures inside a 200 response,
      // so the body has to be checked rather than the HTTP status.
      if (res?.status === "BAD_REQUEST") {
        message.error(res.message);
        return;
      }

      message.success(res?.message ?? "Bulk update saved successfully");
      onSaved(); // let the page reload its table
      onClose();
    } catch (err: any) {
      message.error(err?.response?.data?.message ?? "Something went wrong");
    } finally {
      setSaving(false);
    }
  };


  

  /* ============ build grouped columns from the currently-visible order types ============ */
  // Fixed widths for the Min / Max / Active sub-columns. Also used to size the
// parent group column, which antd needs explicitly set when scroll.y is used
// (otherwise the header/body tables can fall out of sync and the second
// header row disappears or collapses).
const MIN_COL_WIDTH = 100;
const MAX_COL_WIDTH = 100;
const ACTIVE_COL_WIDTH = 110;
const GROUP_COL_WIDTH = MIN_COL_WIDTH + MAX_COL_WIDTH + ACTIVE_COL_WIDTH;

const columns: ColumnsType<MatrixRow> = [
  {
    title: "Hub",
    dataIndex: "hubName",
    key: "hubName",
    fixed: "left",
    width: 180,
  },
  ...visibleOrderTypes.map((ot) => {
    const cellsForType = visibleRows
      .map((r) => r.cellsByOrderType[ot.value])
      .filter((c): c is EditableCell => !!c);
    const allActive = cellsForType.length > 0 && cellsForType.every((c) => c.active);

    return {
      title: ot.label,
      key: `ot-${ot.value}`,
      // Explicit width = sum of children widths. Required so antd's header
      // table and body table stay in sync when scroll.y is set — without
      // this the "Min / Max / Active" sub-header row can fail to render.
      width: GROUP_COL_WIDTH,
      children: [
        {
          title: "Min",
          key: `ot-${ot.value}-min`,
          align: "center" as const,
          width: MIN_COL_WIDTH,
          render: (_: unknown, row: MatrixRow) => {
            const cell = row.cellsByOrderType[ot.value];
            if (!cell) return "-";

            return (
              <InputNumber
                min={0}
                value={cell.minCapacity ?? 0}
                onChange={(v) =>
                  updateCell(row.hubId, ot.value, {
                    minCapacity: Number(v ?? 0),
                  })
                }
              />
            );
          },
        },
        {
          title: "Max",
          key: `ot-${ot.value}-max`,
          align: "center" as const,
          width: MAX_COL_WIDTH,
          render: (_: unknown, row: MatrixRow) => {
            const cell = row.cellsByOrderType[ot.value];
            if (!cell) return "-";

            return (
              <InputNumber
                min={0}
                value={cell.maxCapacity ?? 0}
                onChange={(v) =>
                  updateCell(row.hubId, ot.value, {
                    maxCapacity: Number(v ?? 0),
                  })
                }
              />
            );
          },
        },
        {
          title: (
            <div className="flex items-center justify-center gap-1">
              <Checkbox
                checked={allActive}
                onChange={(e) =>
                  toggleAllForOrderType(ot.value, e.target.checked)
                }
              />
              <span>Active</span>
            </div>
          ),
          key: `ot-${ot.value}-active`,
          align: "center" as const,
          width: ACTIVE_COL_WIDTH,
          render: (_: unknown, row: MatrixRow) => {
            const cell = row.cellsByOrderType[ot.value];
            if (!cell) return "-";

            return (
              <Checkbox
                checked={cell.active}
                onChange={(e) =>
                  updateCell(row.hubId, ot.value, {
                    active: e.target.checked,
                  })
                }
              />
            );
          },
        },
      ],
    };
  }),
];

  const modalFooter = [
    <Button key="cancel" onClick={onClose}>
      Cancel
    </Button>,
    <Button
      key="save"
      type="primary"
      loading={saving}
      disabled={!loaded || rows.length === 0}
      onClick={handleSave}
    >
      Save
    </Button>,
  ];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="📤 Bulk Update — Hub / Order Type"
      width={Math.max(700, 220 + (visibleOrderTypes.length || 1) * 340)}
      footer={modalFooter}
    >
      {/* ── Filter row: Partner (required) → Order Type → Hub Name ── */}
      <div className="flex items-end gap-3 mb-4">
        <div className="flex-1">
          <label htmlFor="bulk-partner-select" className="block mb-1 text-sm font-medium">
            3PL Partner <span className="text-red-500">*</span>
          </label>
          <Select
            id="bulk-partner-select"
            className="w-full"
            placeholder="Select partner"
            options={partners}
            value={partnerId}
            onChange={handlePartnerChange}
            loading={loadingGrid}
          />
        </div>

        <div className="flex-1">
          <label className="block mb-1 text-sm font-medium">Order Type</label>
          <Select
            className="w-full"
            placeholder="All order types"
            options={orderTypes}
            value={selectedOrderTypeId ?? undefined}
            onChange={handleOrderTypeFilterChange}
            disabled={!loaded || orderTypes.length === 0}
            allowClear
          />
        </div>

        <div className="flex-1">
          <label className="block mb-1 text-sm font-medium">Hub Name</label>
          <Select
            className="w-full"
            placeholder="All hubs"
            options={hubOptions}
            value={selectedHubId ?? undefined}
            onChange={handleHubFilterChange}
            disabled={!loaded || hubOptions.length === 0}
            allowClear
          />
        </div>
      </div>

      {loadingGrid && (
        <div className="flex justify-center py-8">
          <Spin />
        </div>
      )}

      {!loadingGrid && loaded && rows.length === 0 && (
        <Empty description="No hubs found for this partner" />
      )}

      {!loadingGrid && loaded && rows.length > 0 && (
        <>
          <div className="mb-3 text-sm">
            <span className="text-gray-500">Partner: </span>
            <strong>{selectedPartnerLabel}</strong>
            {visibleRows.length !== rows.length && (
              <span className="ml-3 text-gray-500">
                Showing {visibleRows.length} of {rows.length} hubs
              </span>
            )}
          </div>
          <Table
            rowKey="hubId"
            dataSource={visibleRows}
            columns={columns}
            pagination={false}
            size="small"
            bordered
            scroll={{ x: "max-content", y: 460 }}
          />
        </>
      )}
    </Modal>
  );
};

export default BulkUpdateModal;