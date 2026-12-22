/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  StateDetails.tsx file - screen used to manage states
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { message } from "antd";

import DataTable from "../components/table/DataTable";
import DynamicFormModal from "../components/form/DynamicForm";
import EditActionButton from "../components/table/EditActionButton";

import {
  getStateDetails,
  getStateById,
  saveState,
} from "../services/stateApi";

import { getCountryList } from "../services/countryApi";

import {
  stateColumns,
  getStateFormConfig,
} from "../data/stateData";

const StateDetails = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");

  const [openForm, setOpenForm] = useState(false);
  const [formData, setFormData] = useState<any>(null);
  const [editId, setEditId] = useState<number | null>(null);

  const [countries, setCountries] = useState<any[]>([]);
 const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);
  const loadCountries = async () => {
    const res = await getCountryList();

    const list = res?.data || [];

    setCountries(
      list.map((c: any) => ({
        label: c.name,
        value: c.id,
      }))
    );
  };

  const fetchStates = async () => {
  try {
    setLoading(true);

    const res = await getStateDetails({
      pageNo,
      pageSize,
      search,
      sortBy,
      sortDir,
    });

    const payload = res?.data || {};

    setData(payload.content || []);
    setTotal(payload.totalElements || 0);
  } catch (error) {
    console.error(error);
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchStates();
  }, [pageNo, pageSize, search, sortBy, sortDir]);

  useEffect(() => {
    loadCountries();
  }, []);

  const handleAdd = () => {
    setEditId(null);
    setFormData(null);
    setOpenForm(true);
  };

  const handleEdit = async (id: number) => {
    try {
      const res = await getStateById(id);

      const state = res?.data;

      setFormData({
        countryId: state.countryId,
        name: state.name,
        code: state.code,
      });

      setEditId(state.id);

      setOpenForm(true);
    } catch {
      message.error("Failed to load state");
    }
  };

  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      id: editId ?? null,
      name: values.name,
      code: values.code,
      countryId: values.countryId,
    };

    const res = await saveState(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Saved");

      setOpenForm(false);
      setEditId(null);
      setFormData(null);

      fetchStates();
    } else {
      message.error(res?.message || "Failed to save state");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save state"
    );
  }
};

  return (
    <>
      <DataTable
        title="State Details"
        description="Manage States"
        data={data}
        columns={stateColumns}
        loading={loading}
        search
        pagination
        sorting
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        searchValue={search}
        onSearch={(v) => {
          setPageNo(1);
          setSearch(v);
        }}
         onSort={(column, direction) => {
        setPageNo(1);
        setSortBy(column);
        setSortDir(direction);
      }}
        onAdd={handleAdd}
        addButtonLabel="➕ Add State"
        actions={(row) => (
          <EditActionButton
            onClick={() => handleEdit(row.id)}
          />
        )}
      />

      <DynamicFormModal
        open={openForm}
        onClose={() => {
          setOpenForm(false);
          setEditId(null);
          setFormData(null);
        }}
        fields={getStateFormConfig(countries)}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit State" : "➕ Add State"}
        initialValues={formData}
        columns={2}
      />
    </>
  );
};

export default StateDetails;