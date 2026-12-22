/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceCategoryDetails.tsx file - screen used to manage service categories and their priorities
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { Button, Modal, message } from "antd";
import { AdjustmentsVerticalIcon } from "@heroicons/react/24/outline";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import ServiceCategoryModal from "../components/form/ServiceCategoryForm";
import EditPriorityModal from "../components/form/EditPriorityModal";
import {
  getServiceCategories,
  exportServiceCategories,
  createServiceCategory,
} from "../services/serviceCategoryApi";
import { serviceCategoryColumns } from "../data/serviceCategoryData";
import type { partner } from "../data/threePlPartnerData";
import { usePermissions } from "../utils/permissions";

/**
 * ServiceCategoryDetails — master-data CRUD page for service categories.
 *
 * Renders a paginated, searchable/sortable service-category list
 * (getServiceCategories) with status filtering. Supports Add/Edit via
 * ServiceCategoryModal, priority editing via EditPriorityModal, and exporting
 * all rows (XLSX/CSV).
 */
const ServiceCategoryDetails = () => {
  const { canMutate } = usePermissions();
  const [data, setData] = useState<partner[]>([]);
  const [loading, setLoading] = useState(false);

  /* paging / filters */
  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // UI input separated from API search param (status routes through the same param)
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");

  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  /* modals */
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [priorityOpen, setPriorityOpen] = useState(false);

  /* ============ FETCH ============ */
  const fetchData = async () => {
    try {
      setLoading(true);

      const params: any = {};
      if (searchValue) params.search = searchValue;
      if (sortBy && sortDir) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }

      const res = await getServiceCategories({ pageNo, pageSize, ...params });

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
  }, [pageNo, pageSize, searchValue, sortBy, sortDir]);

  /* ============ HANDLERS ============ */
  const handleSearch = (value: string) => {
    setPageNo(1);
    setInputValue(value);
    setSearchValue(value);
    setStatusValue("all");
  };

  // Status routes through the `search` param ("true" / "false")
  const handleStatusChange = (value: string) => {
    setPageNo(1);
    setStatusValue(value);
    setInputValue("");
    if (value === "active") setSearchValue("true");
    else if (value === "inactive") setSearchValue("false");
    else setSearchValue("");
  };

  const handleSort = (col: string, dir: string) => {
    setPageNo(1);
    setSortBy(col);
    setSortDir(dir);
  };

  /* Toggle Active/Inactive — re-save the category with `active` flipped. */
  const handleToggleStatus = (row: any) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    const label = `${row.partnerOrderMapping?.partner?.name ?? ""} → ${
      row.partnerOrderMapping?.sfdcOrder?.orderType ?? ""
    }`;
    Modal.confirm({
      title: `${actionLabel} Service Category`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${label}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res: any = await createServiceCategory({
            id: row.id,
            partnerOrderMapping: { id: row.partnerOrderMapping?.id },
            categoryType: row.categoryType,
            generalPriority: row.generalPriority,
            active: next,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          message.success(
            res?.message || `Service category marked ${next ? "Active" : "Inactive"}`,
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
        title="Service Categories"
        data={data}
        columns={serviceCategoryColumns}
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
        onSort={handleSort}
        onAdd={() => {
          setEditId(null);
          setOpen(true);
        }}
        addButtonLabel="➕ Add Service Category"
        toolbarActions={
          <>
            {canMutate && (
              <Button
                type="primary"
                onClick={() => setPriorityOpen(true)}
                style={{
                  background: "linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)",
                  borderColor: "transparent",
                  color: "#fff",
                  fontWeight: 600,
                  boxShadow: "0 2px 6px rgba(37,99,235,0.25)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <AdjustmentsVerticalIcon style={{ width: 16, height: 16 }} />
                Edit Priority
              </Button>
            )}
            <ExportButton
              exporter={exportServiceCategories}
              baseFileName="service-categories"
            />
          </>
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

      <ServiceCategoryModal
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

      <EditPriorityModal
        open={priorityOpen}
        onClose={() => setPriorityOpen(false)}
        onSuccess={fetchData}
      />
    </>
  );
};

export default ServiceCategoryDetails;
