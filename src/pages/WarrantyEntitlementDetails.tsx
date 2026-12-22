/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  WarrantyEntitlementDetails.tsx file - screen used to manage warranty entitlements
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * WarrantyEntitlementDetails — master-data CRUD page for warranty entitlements.
 *
 * Lists partner → warranty-entitlement mappings (paginated, searchable,
 * sortable), with Add/Edit via WarrantyEntitlementModal, an activate/deactivate
 * toggle, and XLSX/CSV export. Mirrors the Service Category page.
 */
import { useEffect, useState } from "react";
import { Modal, message } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import EditActionButton from "../components/table/EditActionButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import WarrantyEntitlementModal from "../components/form/WarrantyEntitlementForm";
import {
  getWarrantyEntitlements,
  saveWarrantyEntitlement,
  exportWarrantyEntitlements,
} from "../services/warrantyEntitlementApi";
import {
  warrantyEntitlementColumns,
  type WarrantyEntitlement,
} from "../data/warrantyEntitlementData";

const WarrantyEntitlementDetails = () => {
  const [data, setData] = useState<WarrantyEntitlement[]>([]);
  const [loading, setLoading] = useState(false);

  /* paging / filters */
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  
  /* modal */
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState("");
const [searchValue, setSearchValue] = useState("");
const [statusValue, setStatusValue] = useState("all");

  /* ============ FETCH ============ */
  const fetchData = async () => {
    try {
      setLoading(true);

      const params: any = {};
      if (searchValue) params.search = searchValue;

      const res = await getWarrantyEntitlements({ pageNo, pageSize, ...params });

      const list =
        res?.data?.content || res?.data?.data || res?.data || [];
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
const handleSearch = (value: string) => {
  setPageNo(1);
  setInputValue(value);
  setSearchValue(value);
  setStatusValue("all");
};

  

  /* Toggle Active/Inactive — re-save the row with `active` flipped. */
  const handleToggleStatus = (row: WarrantyEntitlement) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    const label = `${row.partner?.name ?? ""} → ${
      row.warrantyEntitlementType ?? ""
    }`;
    Modal.confirm({
      title: `${actionLabel} Warranty Entitlement`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${label}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res: any = await saveWarrantyEntitlement({
            id: row.id,
            partner: { id: row.partner?.id },
            warrantyEntitlementType: row.warrantyEntitlementType,
            active: next,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          message.success(
            res?.message ||
              `Warranty entitlement marked ${next ? "Active" : "Inactive"}`,
          );
          fetchData();
        } catch (err: any) {
          message.error(err?.response?.data?.message || "Something went wrong");
        }
      },
    });
  };

const handleStatusChange = (value: string) => {
  setPageNo(1);
  setStatusValue(value);
  setInputValue("");

  if (value === "active") {
    setSearchValue("true");
  } else if (value === "inactive") {
    setSearchValue("false");
  } else {
    setSearchValue("");
  }
};
  return (
    <>
      <DataTable
        title="Warranty Entitlement"
        description="Map 3PL partners to the warranty entitlements they handle"
        data={data}
        columns={warrantyEntitlementColumns}
        loading={loading}
        search
        pagination
       
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(p) => setPageNo(p)}
        onPageSizeChange={(size) => {
          setPageNo(1);
          setPageSize(size);
        }}
        onSearch={handleSearch}
        searchValue={inputValue}
        onStatusChange={handleStatusChange}
        statusValue={statusValue}
       
        onAdd={() => {
          setEditId(null);
          setOpen(true);
        }}
        addButtonLabel="➕ Add Warranty Entitlement"
        toolbarActions={
          <ExportButton
            exporter={exportWarrantyEntitlements}
            baseFileName="warranty-entitlements"
          />
        }
        actions={(row) => (
          <div className="flex items-center gap-3">
            <EditActionButton
              onClick={() => {
                setEditId(row.id);
                setOpen(true);
              }}
            />
            <StatusToggleButton
              active={!!row.active}
              onClick={() => handleToggleStatus(row)}
            />
          </div>
        )}
      />

      <WarrantyEntitlementModal
        open={open}
        editId={editId}
        onClose={() => {
          setOpen(false);
          setEditId(null);
        }}
        onSuccess={() => {
          setOpen(false);
          setEditId(null);
          fetchData();
        }}
      />
    </>
  );
};

export default WarrantyEntitlementDetails;
