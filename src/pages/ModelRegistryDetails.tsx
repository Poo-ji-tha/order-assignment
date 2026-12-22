/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ModelRegistryDetails.tsx file - screen used to register outside scoring modules
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ModelRegistryDetails — master-data CRUD page for the model registry.
 *
 * Renders a paginated, searchable/sortable list of registered models
 * (getModelRegistry). Supports Add/Edit via DynamicFormModal, lazily loading
 * the parameter dropdown (listParameterModels) and submitting via
 * createModelRegistry.
 */
import { useEffect, useState } from "react";
import EditActionButton from "../components/table/EditActionButton";
import { message } from "antd";
import DataTable from "../components/table/DataTable";
import DynamicFormModal from "../components/form/DynamicForm";
import {
  modelRegistryColumns,
  getModelRegistryFormConfig,
  type modelRegistry,
} from "../data/modelRegisteryData";
import {
  getModelRegistry,
  getModelRegistryById,
  createModelRegistry,
  listParameterModels,
} from "../services/modelRegistryApi";

const toArray = (res: any): any[] => {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res?.data?.content)) return res.data.content;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res.content)) return res.content;
  return [];
};

const ModelRegistryDetails = () => {
  const [data, setData] = useState<modelRegistry[]>([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<any>({ search: "" });
  // Don't pre-set sort — initial load hits /parametermodel/showdata/:p/:s
  // with no sortBy/sortDir; only sent once the user clicks a sort header.
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  // Parameter dropdown (lazy-loaded on first Add/Edit)
  const [parameters, setParameters] = useState<
    { label: string; value: number }[]
  >([]);
  const [parametersLoaded, setParametersLoaded] = useState(false);

  const loadParameters = async () => {
    try {
      const res = await listParameterModels();
      const rows = toArray(res);
      // Only parameters flagged useAsFilter=true can be wired to a module here.
      setParameters(
        rows
          .filter((p: any) => p.useAsFilter === false)
          .map((p: any) => ({ label: p.name, value: p.id })),
      );
      setParametersLoaded(true);
    } catch {
      message.error("Failed to load parameters");
    }
  };

  /* ============ FETCH ============ */
  const fetchData = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filters.search) params.search = filters.search;
      if (sortBy && sortDir) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }
      const res = await getModelRegistry({ pageNo, pageSize, ...params });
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
  }, [pageNo, pageSize, filters, sortBy, sortDir]);

  /* ============ HANDLERS ============ */
  const handleSearch = (value: string) => {
    setPageNo(1);
    setFilters({ search: value });
  };

  const handleSort = (col: string, dir: string) => {
    setPageNo(1);
    setSortBy(col);
    setSortDir(dir.toUpperCase());
  };

  const handleAdd = async () => {
    setEditId(null);
    setFormData(null);
    if (!parametersLoaded) await loadParameters();
    setOpenModal(true);
  };

  const handleEdit = async (id: number) => {
    try {
      setLoading(true);
      if (!parametersLoaded) await loadParameters();
      const res = await getModelRegistryById(id);
      const d = res?.data?.data || res?.data || res;
      setFormData({
        name: d?.name ?? "",
        parameterDefinitionId: d?.parameterDefinitionId,
        technology: d?.technology,
        modelHttpType: d?.modelHttpType,
        moduleUrl: d?.moduleUrl,
        requestBodyTemplate: d?.requestBodyTemplate ?? "",
        responseBodyTemplate: d?.responseBodyTemplate ?? "",
        responseExtractPath: d?.responseExtractPath ?? "",
      });
      setEditId(id);
      setOpenModal(true);
    } catch {
      message.error("Failed to load model registry");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }),
      name: values.name,
      parameterDefinitionId: values.parameterDefinitionId,
      technology: values.technology,
      modelHttpType: values.modelHttpType,
      moduleUrl: values.moduleUrl,
      requestBodyTemplate: values.requestBodyTemplate || null,
      responseBodyTemplate: values.responseBodyTemplate || null,
      responseExtractPath: values.responseExtractPath || null,
    };

    const res = await createModelRegistry(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Saved");

      setOpenModal(false);
      setEditId(null);
      setFormData(null);

      fetchData();
    } else {
      message.error(res?.message || "Failed to save model registry");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save model registry"
    );
  }
};

  /* ============ RENDER ============ */
  return (
    <>
      <DataTable
        title="Model Registry"
        description="External calculation modules wired to parameters"
        data={data}
        columns={modelRegistryColumns}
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
        searchValue={filters.search || ""}
        onSort={handleSort}
        onAdd={handleAdd}
        addButtonLabel="➕ Add Model"
        actions={(row) => (
          <div className="flex items-center gap-3">
            <EditActionButton onClick={() => handleEdit(row.id)} />
          </div>
        )}
      />

      <DynamicFormModal
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditId(null);
          setFormData(null);
        }}
        fields={getModelRegistryFormConfig(parameters)}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Model" : "➕ Add Model"}
        initialValues={formData}
        columns={2}
      />
    </>
  );
};

export default ModelRegistryDetails;
