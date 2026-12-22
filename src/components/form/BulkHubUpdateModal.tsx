/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  BulkHubUpdateModal.tsx file - popup used to edit many hub rows at once
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * BulkHubUpdateModal.tsx — edit many hubs of one partner at once.
 *
 * The user picks a 3PL partner, the popup loads every hub that partner owns
 * into an editable grid, and one Save writes all the changes back together.
 * This is far quicker than opening the Edit form once per hub.
 */
import { useEffect, useState } from "react";
import { Modal, Select, Table, Checkbox, Input, Button, message, Empty, Spin } from "antd";
import type { ColumnsType } from "antd/es/table";
import { getHubGrid, bulkSaveHubs } from "../../services/hubApi";

/** One editable hub row inside the grid. */
type GridHub = {
  id: number;
  name: string;
  address: string;
  postalCode: string;
  active: boolean;
};

/** Props of the bulk hub update popup. */
interface Props {
  open: boolean; // whether the popup is on screen
  onClose: () => void; // called when the user cancels
  onSaved: () => void; // called after a successful save, so the page reloads
  partners: { label: string; value: number }[]; // partner dropdown options
}

/**
 * BulkHubUpdateModal
 * ------------------
 * Popup that loads one partner's hubs into an editable grid and saves every
 * change in a single request.
 *
 * @param open     whether the popup is showing.
 * @param onClose  handler for Cancel.
 * @param onSaved  handler called once the save succeeds.
 * @param partners options for the partner dropdown.
 * @returns the bulk update popup.
 */
const BulkHubUpdateModal = ({ open, onClose, onSaved, partners }: Props) => {
  const [partnerId, setPartnerId] = useState<number | null>(null); // chosen partner
  const [loading, setLoading] = useState(false); // grid is being fetched
  const [saving, setSaving] = useState(false); // save is in flight
  const [rows, setRows] = useState<GridHub[]>([]); // the editable grid
  const [loaded, setLoaded] = useState(false); // a grid has been fetched at least once

  // Clear everything when the popup closes, so it opens fresh next time.
  useEffect(() => {
    if (!open) {
      setPartnerId(null);
      setRows([]);
      setLoaded(false);
    }
  }, [open]);

  /**
   * handlePartnerChange
   * -------------------
   * Loads the chosen partner's hubs into the grid.
   *
   * @param value database id of the partner the user picked.
   * @returns nothing; failures are reported with a pop-up message.
   */
  const handlePartnerChange = async (value: number) => {
    setPartnerId(value);
    setLoaded(false);
    try {
      setLoading(true);
      const res = await getHubGrid(value);

      // The envelope is sometimes nested one level deeper, so try both shapes.
      const list: GridHub[] = res?.data?.data ?? res?.data ?? [];

      setRows(list);
      setLoaded(true);
    } catch (err: any) {
      message.error(err?.response?.data?.message ?? "Failed to load grid");
    } finally {
      setLoading(false);
    }
  };

  /**
   * updateRow
   * ---------
   * Applies an edit to one row of the grid, leaving the others untouched.
   *
   * @param id    database id of the hub being edited.
   * @param patch the fields that changed and their new values.
   * @returns nothing.
   */
  const updateRow = (id: number, patch: Partial<GridHub>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  /**
   * toggleAll
   * ---------
   * Switches every hub in the grid on or off at once, from the tick box in
   * the Active column header.
   *
   * @param checked true to activate every row, false to deactivate them all.
   * @returns nothing.
   */
  const toggleAll = (checked: boolean) => {
    setRows((prev) => prev.map((r) => ({ ...r, active: checked })));
  };

  /**
   * handleSave
   * ----------
   * Sends the whole grid back to the server in one call and closes the popup
   * when it succeeds.
   *
   * @returns nothing; failures are reported with a pop-up message.
   */
  const handleSave = async () => {
    if (!partnerId) return; // nothing chosen, nothing to save

    try {
      setSaving(true);

      // Send only the fields the endpoint expects.
      const payload = rows.map((r) => ({
        id: r.id,
        name: r.name,
        address: r.address,
        postalCode: r.postalCode,
        active: r.active,
      }));

      const res = await bulkSaveHubs(partnerId, payload);
      const body = res?.data;

      // This endpoint reports validation failures inside a 200 response,
      // so the body has to be checked rather than relying on the HTTP status.
      if (body?.status === "BAD_REQUEST") {
        message.error(body.message);
        return;
      }

      message.success(body?.message ?? "Bulk update saved successfully");
      onSaved(); // let the page reload its table
      onClose();
    } catch (err: any) {
      message.error(err?.response?.data?.message ?? "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // Drives the tick box in the Active column header: fully ticked when every
  // row is active, and part-ticked when only some of them are.
  const allActive = rows.length > 0 && rows.every((r) => r.active);
  const someActive = rows.some((r) => r.active) && !allActive;

  const columns: ColumnsType<GridHub> = [
    {
      title: "Hub Name",
      dataIndex: "name",
      key: "name",
      width: 200,
      render: (_, row) => (
        <Input
          value={row.name}
          onChange={(e) => updateRow(row.id, { name: e.target.value })}
        />
      ),
    },
    {
      title: "Address",
      dataIndex: "address",
      key: "address",
      render: (_, row) => (
        <Input
          value={row.address}
          onChange={(e) => updateRow(row.id, { address: e.target.value })}
        />
      ),
    },
    {
      title: "Postal Code",
      dataIndex: "postalCode",
      key: "postalCode",
      width: 160,
      render: (_, row) => (
        <Input
          value={row.postalCode}
          onChange={(e) => updateRow(row.id, { postalCode: e.target.value })}
        />
      ),
    },
    {
      title: (
        <Checkbox
          checked={allActive}
          indeterminate={someActive}
          onChange={(e) => toggleAll(e.target.checked)}
        >
          Active
        </Checkbox>
      ),
      dataIndex: "active",
      key: "active",
      width: 100,
      render: (_, row) => (
        <Checkbox
          checked={row.active}
          onChange={(e) => updateRow(row.id, { active: e.target.checked })}
        />
      ),
    },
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
      title="📤 Bulk Update — Hubs"
      width={1200}
      footer={modalFooter}
    >
      <div className="mb-4">
        <label htmlFor="bulk-partner-select" className="block mb-1 text-sm font-medium">
          3PL Partner
        </label>
        <Select
          id="bulk-partner-select"
          className="w-full"
          placeholder="Select partner"
          options={partners}
          value={partnerId}
          onChange={handlePartnerChange}
        />
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <Spin />
        </div>
      )}

      {!loading && loaded && rows.length === 0 && (
        <Empty description="No hubs found for this partner" />
      )}

      {!loading && loaded && rows.length > 0 && (
        <Table
          rowKey="id"
          dataSource={rows}
          columns={columns}
          pagination={false}
          size="small"
          scroll={{ y: 420 }}
        />
      )}
    </Modal>
  );
};

export default BulkHubUpdateModal;