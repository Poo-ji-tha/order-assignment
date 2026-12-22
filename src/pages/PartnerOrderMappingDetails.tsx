/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  PartnerOrderMappingDetails.tsx file - screen used to map partners to order types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { Modal, message } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import DynamicFormModal from "../components/form/DynamicForm";
import {
  mappingColumns,
  getMappingFormConfig,
} from "../data/partnerOrderMappingData";
import type { Mapping } from "../data/partnerOrderMappingData";
import {
  getMappings,
  createMapping,
  exportMappings,
  listMappings,
} from "../services/partnerOrderMappingApi";

/**
 * PartnerOrderMappingDetails — master-data CRUD page mapping 3PL service
 * partners to SFDC order types.
 *
 * Renders a paginated, searchable/sortable mapping list (getMappings) with
 * status filtering. Supports Add/Edit via DynamicFormModal, lazily loading
 * partner and order-type dropdowns (listMappings) and exporting all rows.
 */
const PartnerOrderMappingDetails = () => {
  const [data, setData] = useState<Mapping[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");
 

  const [openForm, setOpenForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  const [partners, setPartners] = useState<any[]>([]);
  const [orderTypes, setOrderTypes] = useState<any[]>([]);
  const [dropdownsLoaded, setDropdownsLoaded] = useState(false);

  /* ============ DROPDOWNS (lazy — only when form opens) ============ */
  // Load both dropdowns from /map/list. Partner and Order Type are
  // independent — Order Type is NOT filtered by the selected partner.
  // Response shape: { data: { PartnerList: [...], OrderTypeList: [...] } }
  const loadDropdowns = async () => {
    try {
      const res = await listMappings();
      const d = res?.data ?? {};
      const partnerList = Array.isArray(d.PartnerList) ? d.PartnerList : [];
      const orderTypeList = Array.isArray(d.OrderTypeList)
        ? d.OrderTypeList
        : [];
      setPartners(
        partnerList.map((p: any) => ({ label: p.name, value: p.id })),
      );
      setOrderTypes(
        orderTypeList.map((o: any) => ({
          label: o.orderType ?? o.name,
          value: o.id,
        })),
      );
      setDropdownsLoaded(true);
    } catch {
      message.error("Failed to load dropdowns");
    }
  };

  /* ============ FETCH ============ */
  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchValue) params.search = searchValue;
      const res = await getMappings({ pageNo, pageSize, ...params });
      const list = res?.data?.content || res?.data?.data || res?.data || [];
      const totalCount =
        res?.data?.totalElements || res?.data?.total || list.length;
      setData(list);
      setTotal(totalCount);
    } catch {
      /* error surfaced via toast / axios interceptor */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchData();
  }, [pageNo, pageSize, searchValue]);

  /* ============ HANDLERS ============ */
  const handleAdd = async () => {
    setEditId(null);
    setFormData(null);
    if (!dropdownsLoaded) await loadDropdowns();
    setOpenForm(true);
  };



const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }),
      partner: { id: values.partnerId },
      sfdcOrder: { id: values.orderTypeId },
      active: values.active ?? true,
    };

    const res = await createMapping(payload);

    if (res.status === "200" || res.status === 200 || res.status === "OK" || res.status === "ok") {
      message.success(res?.message || "Saved");
      setOpenForm(false);
      setEditId(null);
      setFormData(null);
      fetchData();
    } else {
      message.error(res?.message || "Failed to save mapping");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save mapping"
    );
  }
};

  /* Toggle Active/Inactive — re-save the mapping with `active` flipped. */
  const handleToggleStatus = (row: Mapping) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    const label = `${row.partner?.name ?? ""} → ${row.sfdcOrder?.orderType ?? ""}`;
    Modal.confirm({
      title: `${actionLabel} Mapping`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${label}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res = await createMapping({
            id: row.id,
            partner: { id: row.partner.id },
            sfdcOrder: { id: row.sfdcOrder.id },
            active: next,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          message.success(
            res?.message || `Mapping marked ${next ? "Active" : "Inactive"}`,
          );
          fetchData();
        } catch (err: any) {
          message.error(err?.response?.data?.message || "Something went wrong");
        }
      },
    });
  };

  return (
    <>
      <DataTable
        title="3PL Order Mapping"
        description="Map order types to 3PL partners"
        data={data}
        columns={mappingColumns}
        loading={loading}
        search
        pagination
       
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        onSearch={(v) => {
          setPageNo(1);
          setInputValue(v);
          setSearchValue(v);
          setStatusValue("all");
        }}
        searchValue={inputValue}
        onStatusChange={(v) => {
          setPageNo(1);
          setStatusValue(v);
          setInputValue("");
          if (v === "active") setSearchValue("true");
          else if (v === "inactive") setSearchValue("false");
          else setSearchValue("");
        }}
        statusValue={statusValue}
       
        onAdd={handleAdd}
        addButtonLabel="➕ Add Mapping"
        toolbarActions={
          <ExportButton
            exporter={exportMappings}
            baseFileName="partner-order-mappings"
          />
        }
        actions={(row) => (
          <div className="flex items-center gap-3">
            
            <StatusToggleButton
              active={!!row.active}
              onClick={() => handleToggleStatus(row)}
            />
          </div>
        )}
      />

      <DynamicFormModal
        open={openForm}
        onClose={() => {
          setOpenForm(false);
          setEditId(null);
          setFormData(null);
        }}
        fields={getMappingFormConfig(partners, orderTypes)}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Mapping" : "➕ Add Mapping"}
        initialValues={formData}
      />
    </>
  );
};

export default PartnerOrderMappingDetails;
