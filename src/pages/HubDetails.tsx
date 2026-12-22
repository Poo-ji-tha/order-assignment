/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  HubDetails.tsx file - screen used to manage distribution hubs
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { Button, Modal, message } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import EditActionButton from "../components/table/EditActionButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import DynamicFormModal from "../components/form/DynamicForm";
import BulkHubUpdateModal from "../components/form/BulkHubUpdateModal";
import { hubColumns, getHubFormConfig } from "../data/hubData";
import type { Hub } from "../data/hubData";
import {
  getHubs,
  getHubById,
  createHub,
  exportHubs,
} from "../services/hubApi";
import { listOfPlPartners } from "../services/dropdownListsApi";
import { usePermissions } from "../utils/permissions";

/**
 * HubDetails — master-data CRUD page for hubs (a.k.a. LMH coverage).
 *
 * Renders a paginated, searchable/sortable hub list (getHubs) with status
 * filtering. Supports Add/Edit via DynamicFormModal, bulk update per
 * partner (BulkHubUpdateModal), and exporting all rows (XLSX/CSV).
 * Also loads the 3PL partner dropdown on mount.
 */
const HubDetails = () => {
  const { canMutate } = usePermissions();
  const [data, setData] = useState<Hub[]>([]);
  const [loading, setLoading] = useState(false);

  /* paging / filters */
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  /* modals */
  const [openForm, setOpenForm] = useState(false);
  const [openBulk, setOpenBulk] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  /* dropdown */
  const [partners, setPartners] = useState<any[]>([]);

  /* ============ LOAD PARTNERS ONCE ============ */
  useEffect(() => {
    (async () => {
      try {
        const res = await listOfPlPartners();
        const list = res?.data?.data || res?.data || [];
        setPartners(list.map((p: any) => ({ label: p.name, value: p.id })));
      } catch {
        /* silent */
      }
    })();
  }, []);

  /* ============ FETCH DATA ============ */
  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (searchValue) params.search = searchValue;
      if (sortBy && sortDir) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }
      const res = await getHubs({ pageNo, pageSize, ...params });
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
  }, [pageNo, pageSize, searchValue, sortBy, sortDir]);

  /* ============ HANDLERS ============ */
  const handleSearch = (v: string) => {
    setPageNo(1);
    setInputValue(v);
    setSearchValue(v);
    setStatusValue("all");
  };
  const handleStatus = (v: string) => {
    setPageNo(1);
    setStatusValue(v);
    setInputValue("");
    if (v === "active") setSearchValue("true");
    else if (v === "inactive") setSearchValue("false");
    else setSearchValue("");
  };
  const handleSort = (col: string, dir: string) => {
    setPageNo(1);
    setSortBy(col);
    setSortDir(dir);
  };

  const handleEdit = async (id: number) => {
    try {
      setLoading(true);
      const res = await getHubById(id);
      const data = res?.data?.hub ?? {};
      const row = data.serviceProviderHub ?? data.data ?? data;

      if (
        row?.partner?.id &&
        !partners.some((p) => p.value === row.partner.id)
      ) {
        setPartners((prev) => [
          ...prev,
          { label: row.partner.name, value: row.partner.id },
        ]);
      }

      setFormData({
        partnerId: row?.partner?.id,
        name: row?.name,
        address: row?.address,
        postalCode: row?.postalCode,
        active: row?.active ?? true,
      });
      setEditId(id);
      setOpenForm(true);
    } catch {
      message.error("Failed to load hub");
    } finally {
      setLoading(false);
    }
  };

const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }),
      name: values.name,
      address: values.address,
      postalCode: values.postalCode,
      active: values.active ?? true,
      partner: values.partnerId ? { id: values.partnerId } : null,
    };

    const res = await createHub(payload);

    if (res?.status === "200" || res?.status === 200 || res?.status === "OK") {
      message.success(res?.message || "Saved");
      setOpenForm(false);
      setEditId(null);
      setFormData(null);
      fetchData();
    } else {
      message.error(res?.message || "Failed to save hub");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save hub"
    );
  }
};

  /* Toggle Active/Inactive — re-save the hub with `active` flipped. */
  const handleToggleStatus = (row: Hub) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    Modal.confirm({
      title: `${actionLabel} Hub`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${row.name}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res = await createHub({
            id: row.id,
            name: row.name,
            address: row.address,
            postalCode: row.postalCode,
            active: next,
            partner: row.partner?.id ? { id: row.partner.id } : null,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          message.success(
            res?.message || `${row.name} marked ${next ? "Active" : "Inactive"}`,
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
        title="Hub"
        description="Manage hub locations and capacity per 3PL partner"
        data={data}
        columns={hubColumns}
        loading={loading}
        search
        pagination
        sorting
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        onSearch={handleSearch}
        onStatusChange={handleStatus}
        searchValue={inputValue}
        statusValue={statusValue}
        onSort={handleSort}
        onAdd={() => {
          setEditId(null);
          setFormData(null);
          setOpenForm(true);
        }}
        addButtonLabel="➕ Add Hub"
        headerActions={
          canMutate ? (
            <Button onClick={() => setOpenBulk(true)}>📤 Bulk Update</Button>
          ) : undefined
        }
        toolbarActions={
          <div className="flex items-center gap-2">
            {/* <Button onClick={handleDownloadTemplate}>
              📄 Download Template
            </Button> */}
            <ExportButton exporter={exportHubs} baseFileName="hubs" />
          </div>
        }
        actions={(row) => (
          <div className="flex items-center gap-3">
            <EditActionButton onClick={() => handleEdit(row.id)} />
            <StatusToggleButton
              active={row.active}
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
        fields={getHubFormConfig(partners, !!editId)} 
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Hub" : "➕ Add Hub"}
        initialValues={formData}
      />

      <BulkHubUpdateModal
        open={openBulk}
        onClose={() => setOpenBulk(false)}
        onSaved={fetchData}
        partners={partners}
      />
    </>
  );
};

export default HubDetails;