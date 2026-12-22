/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CoverageBulkUpdateModal.tsx file - popup used to edit many coverage rows at once
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * CoverageBulkUpdateModal — filter-driven bulk editor for coverage rows.
 *
 * User narrows down coverage by Partner, Country, State, City, Postal Code,
 * and/or Order Type, then edits Priority/Active inline for as many rows as
 * needed, saving all changes in a single POST /coverage/bulkupdate call.
 */
import { useCallback, useMemo, useState, useEffect } from "react";
import { Modal, Select, InputNumber, Checkbox, Table, Button, message, Empty, Spin } from "antd";
import type { ColumnsType } from "antd/es/table";
import { listOfOrderTypes } from "../../services/orderTypeApi"
import { getCoverageFiltered, bulkUpdateCoverage } from "../../services/coverageApi";
import {
  listCountries,
  listStates,
  listCities,
  listPostalCodes,
} from "../../services/locationApi";

type Option = { label: string; value: number };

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
  orderTypeId: number;
  orderTypeName: string;
  serviceCategoryId: number;
  categoryName: string;
  priority: number | null;
  active: boolean;
}

interface EditableRow extends CoverageRow {
  _dirty?: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  partners: Option[];
}

const toArray = (res: any): any[] => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

const CoverageBulkUpdateModal = ({ open, onClose, onSaved, partners }: Props) => {
  const [partnerId, setPartnerId] = useState<number | null>(null);
 const [countryId, setCountryId] = useState<number | null>(null);
const [stateId, setStateId] = useState<number | null>(null);
const [cityId, setCityId] = useState<number | null>(null);
const [postalCodeId, setPostalCodeId] = useState<number | null>(null);
  // NOTE: no "list all order types" endpoint exists in coverageApi.ts —
  // getOrderTypesByHub requires a hubId, which isn't known at this filter
  // stage. Using a plain numeric input until a real lookup is available.
  const [orderTypeId, setOrderTypeId] = useState<number | null>(null);

  const [countries, setCountries] = useState<Option[]>([]);
const [states, setStates] = useState<Option[]>([]);
const [cities, setCities] = useState<Option[]>([]);
const [postalCodes, setPostalCodes] = useState<Option[]>([]);
const [orderTypes, setOrderTypes] = useState<Option[]>([]);

  const [rows, setRows] = useState<EditableRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const resetFilters = () => {
    setPartnerId(null);
    setCountryId(null);
    setStateId(null);
    setCityId(null);
    setPostalCodeId(null);
    setOrderTypeId(null);
    setRows([]);
    setLoaded(false);
  };

  const handleModalClose = () => {
    resetFilters();
    onClose();
  };

useEffect(() => {
  if (!open) return;

  const loadLookups = async () => {
    try {
      const [countryRes, orderTypeRes] = await Promise.all([
        listCountries(),
        listOfOrderTypes(), // or getOrderTypes()
      ]);

      setCountries(
        toArray(countryRes).map((c: any) => ({
          label: c.name,
          value: c.id,
        }))
      );
      
      setOrderTypes(
        toArray(orderTypeRes.data.content).map((o: any) => ({
          label: o.orderType,
          value: o.id,
        }))
      );
    } catch {
      message.error("Failed to load lookup data");
    }
  };

  loadLookups();
}, [open]);



const handleCountryChange = async (value: number | null) => {
  setCountryId(value);

  setStateId(null);
  setCityId(null);
  setPostalCodeId(null);

  setStates([]);
  setCities([]);
  setPostalCodes([]);

  if (!value) return;

  try {
    const res = await listStates(value);

    setStates(
      toArray(res).map((s: any) => ({
        label: s.name,
        value: s.id,
      }))
    );
  } catch {
    message.error("Failed to load states");
  }
};

const handleStateChange = async (value: number | null) => {
  setStateId(value);

  setCityId(null);
  setPostalCodeId(null);

  setCities([]);
  setPostalCodes([]);

  if (!value) return;

  try {
    const res = await listCities(value);

    setCities(
      toArray(res).map((c: any) => ({
        label: c.name,
        value: c.id,
      }))
    );
  } catch {
    message.error("Failed to load cities");
  }
};

const handleCityChange = async (value: number | null) => {
  setCityId(value);

  setPostalCodeId(null);

  setPostalCodes([]);

  if (!value) return;

  try {
    const res = await listPostalCodes(value);

    setPostalCodes(
      toArray(res).map((p: any) => ({
        label: p.zipCode,
        value: p.id,
      }))
    );
  } catch {
    message.error("Failed to load postal codes");
  }
};

const handlePostalCodeChange = (value: number | null) => {
  setPostalCodeId(value);
};

const buildParams = () => {
  const params: Record<string, any> = {};

  if (partnerId) params.partnerId = partnerId;
  if (countryId) params.countryId = countryId;
  if (stateId) params.stateId = stateId;
  if (cityId) params.cityId = cityId;
  if (postalCodeId) params.postalCodeId = postalCodeId;
  if (orderTypeId) params.orderTypeId = orderTypeId;

  return params;
};
  
  const handleSearch = async () => {
    const params = buildParams();

    if (Object.keys(params).length === 0) {
      setRows([]);
      setLoaded(false);
      message.info("Select at least one filter before searching.");
      return;
    }

    setLoading(true);

    try {
      const res = await getCoverageFiltered(params);

      setRows(
        toArray(res).map((r) => ({
          ...r,
          _dirty: false,
        }))
      );

      setLoaded(true);
    } catch (err: any) {
      message.error(
        err?.response?.data?.message ??
          "Failed to load coverage"
      );
    } finally {
      setLoading(false);
    }
  };

    const updateRow = useCallback((hubCoverageId: number, patch: Partial<EditableRow>) => {
      setRows((prev) =>
        prev.map((r) => (r.hubCoverageId === hubCoverageId ? { ...r, ...patch, _dirty: true } : r)),
      );
    }, []);

  const dirtyCount = useMemo(() => rows.filter((r) => r._dirty).length, [rows]);

  const handleSave = async () => {
    const dirtyRows = rows.filter((r) => r._dirty);
    if (dirtyRows.length === 0) {
      message.info("No changes to save.");
      return;
    }

    // Validate priorities before sending.
    const invalid = dirtyRows.some(
      (r) => r.priority === null || r.priority === undefined || !Number.isInteger(r.priority) || r.priority < 1,
    );
    if (invalid) {
      message.error("Priority must be set to a whole number of 1 or greater for every edited row.");
      return;
    }

    setSaving(true);
    try {
      const payload = dirtyRows.map((r) => ({
        hubCoverageId: r.hubCoverageId,
        priority: Number(r.priority),
        active: r.active,
      }));
      const res: any = await bulkUpdateCoverage(payload);
      if (res?.status === "BAD_REQUEST") {
        message.error(res.message);
        return;
      }
      message.success(res?.message ?? "Coverage updated successfully");
      onSaved();
      handleModalClose();
    } catch (err: any) {
      message.error(err?.response?.data?.message ?? "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo<ColumnsType<EditableRow>>(
    () => [
      { title: "Service Provider", dataIndex: "serviceProviderName", key: "serviceProviderName", width: 140 },
      { title: "Hub Name", dataIndex: "hubName", key: "hubName", width: 140 },
      { title: "Hub Address", dataIndex: "hubAddress", key: "hubAddress", width: 200 },
      { title: "Postal Code", dataIndex: "postalCode", key: "postalCode", width: 110 },
      { title: "Order Type", dataIndex: "orderTypeName", key: "orderTypeName", width: 140 },
      { title: "Category", dataIndex: "categoryName", key: "categoryName", width: 110 },
      {
        title: "Priority",
        key: "priority",
        width: 100,
        render: (_: unknown, row) => (
          <InputNumber
            min={1}
            precision={0}
            className="w-20"
            value={row.priority ?? undefined}
            onChange={(v) => updateRow(row.hubCoverageId, { priority: v ?? null })}
          />
        ),
      },
      {
        title: "Active",
        key: "active",
        width: 90,
        render: (_: unknown, row) => (
          <Checkbox
            checked={row.active}
            onChange={(e) => updateRow(row.hubCoverageId, { active: e.target.checked })}
          />
        ),
      },
    ],
    [updateRow],
  );
  return (
    <Modal
      open={open}
      onCancel={handleModalClose}
      title="📤 Bulk Update — Coverage"
      width={1200}
      footer={[
        <Button key="cancel" onClick={handleModalClose}>
          Cancel
        </Button>,
        <Button key="save" type="primary" loading={saving} disabled={dirtyCount === 0} onClick={handleSave}>
          Save {dirtyCount > 0 ? `(${dirtyCount})` : ""} Changes
        </Button>,
      ]}
    >
      {/* Filter row */}
      <div className="grid grid-cols-3 gap-3 mb-2 md:grid-cols-7">
        <div>
          <label className="block mb-1 text-sm font-medium">
            Partner
          </label>
          <Select
            className="w-full"
            placeholder="Partner"
            options={partners}
            showSearch
            optionFilterProp="label"
            virtual
            listHeight={320}
            value={partnerId ?? undefined}
            onChange={setPartnerId}
            allowClear
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-medium">Country</label>
          <Select
            className="w-full"
            placeholder="Country"
            options={countries}
            showSearch
            optionFilterProp="label"
            virtual
            listHeight={320}
            value={countryId ?? undefined}
            onChange={handleCountryChange}
            allowClear
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-medium">State</label>
          <Select
              className="w-full"
              placeholder="State"
              options={states}
              showSearch
              optionFilterProp="label"
              virtual
              listHeight={320}
              value={stateId ?? undefined}
              onChange={handleStateChange}
              allowClear
              disabled={!countryId}
            />
        </div>
        <div>
          <label className="block mb-1 text-sm font-medium">City</label>
          <Select
            className="w-full"
            placeholder="City"
            options={cities}
            showSearch
            optionFilterProp="label"
            virtual
            listHeight={320}
            value={cityId ?? undefined}
            onChange={handleCityChange}
            allowClear
            disabled={!stateId}
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-medium">Postal Code</label>
          <Select
            className="w-full"
            placeholder="Postal Code"
            options={postalCodes}
            showSearch
            optionFilterProp="label"
            virtual
            listHeight={320}
            value={postalCodeId ?? undefined}
            onChange={handlePostalCodeChange}
            allowClear
            disabled={!cityId}
          />
        </div>
        <div>
          <label className="block mb-1 text-sm font-medium">Order Type </label>
          <Select
              className="w-full"
              placeholder="Order Type"
              options={orderTypes}
              showSearch
              optionFilterProp="label"
              virtual
              listHeight={320}
              value={orderTypeId ?? undefined}
              onChange={(value) => setOrderTypeId(value)}
              allowClear
            />
        </div>
        <Button
          type="primary"
          className="self-end"
          loading={loading}
          onClick={handleSearch}
        >
          Search
        </Button>
      </div>

      

      {loading && (
        <div className="flex justify-center py-8">
          <Spin />
        </div>
      )}

      {!loading && loaded && rows.length === 0 && <Empty description="No coverage found for these filters" />}

      {!loading && rows.length > 0 && (
        <Table
          rowKey="hubCoverageId"
          dataSource={rows}
          columns={columns}
          virtual
          pagination={false}
          size="small"
          bordered
          scroll={{ x: "max-content", y: 460 }}
          rowClassName={(row) => (row._dirty ? "bg-amber-50" : "")}
        />
      )}
    </Modal>
  );
};

export default CoverageBulkUpdateModal;