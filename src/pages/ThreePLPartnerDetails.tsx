/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ThreePLPartnerDetails.tsx file - screen used to manage 3PL partners
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { message, Modal } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import EditActionButton from "../components/table/EditActionButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import ThreePLPartnerFormModal from "../components/form/ThreePlPartnerForm";
import {
  getThreePLPartners,
  exportThreePLPartners,
  createThreePLPartner,
} from "../services/threePlPartnerApi";
import { threePlPartnerColumns } from "../data/threePlPartnerData";
import type { partner } from "../data/threePlPartnerData";

/**
 * ThreePLPartnerDetails — master-data CRUD page for 3PL partners.
 *
 * Renders a paginated, searchable/sortable partner list (getThreePLPartners)
 * with status filtering. Supports Add/Edit via ThreePLPartnerFormModal and
 * exporting all rows (XLSX/CSV).
 */
const ThreePLPartnerDetails = () => {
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

  /* modal */
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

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

      const res = await getThreePLPartners({ pageNo, pageSize, ...params });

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
  const handlePageSizeChange = (size: number) => {
    setPageNo(1); // reset to first page when page size changes
    setPageSize(size);
  };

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

  // No dedicated status endpoint — re-save the partner with `active` flipped
  // (the /partner/save endpoint upserts when an id is present).
  const handleToggleStatus = (row: partner) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    Modal.confirm({
      title: `${actionLabel} 3PL Partner`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${row.name}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res = await createThreePLPartner({
            id: row.id,
            name: row.name,
            partnerType: row.partnerType,
            active: next,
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
        title="3PL Partners"
        data={data}
        columns={threePlPartnerColumns}
        loading={loading}
        search
        pagination
        sorting
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(p) => setPageNo(p)}
        onPageSizeChange={handlePageSizeChange}
        onSearch={handleSearch}
        searchValue={inputValue}
        onStatusChange={handleStatusChange}
        statusValue={statusValue}
        onSort={handleSort}
        onAdd={() => {
          setEditId(null);
          setOpen(true);
        }}
        addButtonLabel="➕ Add 3PL Partner"
        toolbarActions={
          <ExportButton
            exporter={exportThreePLPartners}
            baseFileName="3pl-partners"
          />
        }
        actions={(row) => (
          <div className="flex items-center gap-2">
            <EditActionButton onClick={() => {
              setEditId(row.id);
              setOpen(true);
            }} />
            <StatusToggleButton
              active={row.active}
              onClick={() => handleToggleStatus(row)}
            />
          </div>
        )}
      />

      <ThreePLPartnerFormModal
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

export default ThreePLPartnerDetails;
