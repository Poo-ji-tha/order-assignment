/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ParameterDefinitionDetails.tsx file - screen used to define the scoring parameters
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ParameterDefinitionDetails — master-data CRUD page for parameter definitions.
 *
 * Renders a paginated, searchable/sortable parameter-definition list
 * (getParameterDefinitions) with status filtering. Supports Add/Edit via
 * DynamicFormModal (createParameterDefinition, getParameterDefinitionById).
 */
import { useEffect, useState } from "react";
import DataTable from "../components/table/DataTable";
import type { parameterDef } from "../data/parameterDefData";
import {
  parameterDefColumns,
  ParameterDefFormConfig,
} from "../data/parameterDefData";
import EditActionButton from "../components/table/EditActionButton";
import DynamicFormModal from "../components/form/DynamicForm";

import {
  getParameterDefinitionById,
  createParameterDefinition,
  getParameterDefinitions,
} from "../services/parameterDefApi";
import { message } from "antd";

/* ================= COMPONENT ================= */
const ParameterDefinitionDetails = () => {
  const [data, setData] = useState<parameterDef[]>([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<any>({
    search: undefined,
    status: undefined,
  });
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDir, setSortDir] = useState<string | undefined>(undefined);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  /* ================= FETCH API ================= */
  const fetchOrderTypes = async () => {
    try {
      setLoading(true);

      const params: Record<string, any> = {
        pageNo,
        pageSize,
      };
      if (filters.search) params.search = filters.search;
      if (filters.status !== undefined) params.status = filters.status;
      if (sortBy) params.sortBy = sortBy;
      if (sortDir) params.sortDir = sortDir;

      const res = await getParameterDefinitions(params);

      // 🔥 Adjust based on backend response
      const list =
        res?.data?.content || // Spring boot
        res?.data?.data || // custom
        res?.data || // fallback
        [];

      const totalCount =
        res?.data?.totalElements || res?.data?.total || list.length;

      // ✅ Map API → UI
      setData(list);
      setTotal(totalCount);
    } catch {
      /* error surfaced via toast / axios interceptor */
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    setPageNo(1);

    setFilters((prev: any) => ({
      ...prev,
      search: value || undefined,
      status: undefined, // 🔥 RESET dropdown
    }));
  };
  useEffect(() => {
    fetchOrderTypes();
  }, [pageNo, pageSize, filters, sortBy, sortDir]);

  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }),
      name: values.name,
      dataType: values.dataType,
      useAsFilter: values.useAsFilter ?? false,
      direction: values.useAsFilter ? null : values.direction,
      description: values.description,
    };

    const res = await createParameterDefinition(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Saved");

      setOpenModal(false);
      setEditId(null);
      setFormData(null);

      fetchOrderTypes();
    } else {
      message.error(res?.message || "Failed to save parameter definition");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save parameter definition"
    );
  }
};

const handleSort = (column: string, direction: string) => {
  setPageNo(1); // reset page
  setSortBy(column);
  setSortDir(direction);
};
  /**===================Execute when edit button clicks in the order type table ========================= */
  const handleEdit = async (id: number) => {
    try {
      setLoading(true);

      const res = await getParameterDefinitionById(id);
      const data = res?.data?.data || res?.data || res;

      setFormData({
        name: data.name,
        dataType: data.dataType,
        useAsFilter: data.useAsFilter,
        direction: data.direction,
        description: data.description,
      });

      setEditId(id);
      setOpenModal(true);
    } catch {
      /* error surfaced via toast / axios interceptor */
    } finally {
      setLoading(false);
    }
  };
  

  /* ================= RENDER ================= */
  return (
    <>
      <DataTable
        title="Parameter Definitions"
        data={data}
        columns={parameterDefColumns}
        loading={loading}
        search={true}
        pagination={true}
        sorting={true}
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={(page) => setPageNo(page)}
        onPageSizeChange={(size) => setPageSize(size)}
        onSearch={handleSearch}
        // onStatusChange={handleStatusChange}
        searchValue={filters.search || ""}
        onSort={handleSort}
        onAdd={() => {
          setEditId(null);
          setFormData(null);
          setOpenModal(true);
        }}
        addButtonLabel="➕ Add Parameter "
        actions={(row) => (
          <div className="flex items-center gap-3">
            <EditActionButton onClick={() => handleEdit(row.id)} />
          </div>
        )}
      />

      {/* =============✅ MODAL HERE to add edit the order type fields(ONLY ONCE) =============*/}

      <DynamicFormModal
  open={openModal}
  onClose={() => {
    setOpenModal(false);
    setEditId(null);
    setFormData(null);
  }}
  fields={ParameterDefFormConfig}
  onSubmit={handleSubmit}
  title={
    editId
      ? "✏️ Edit Parameter Definition"
      : "➕ Add Parameter Definition"
  }
  initialValues={formData}
/>
    </>
  );
};

export default ParameterDefinitionDetails;
