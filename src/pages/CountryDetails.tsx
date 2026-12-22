/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CountryDetails.tsx file - screen used to manage countries
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";

import DataTable from "../components/table/DataTable";
import { getCountryDetails, createCountry, getCountryById } from "../services/countryApi";
import {
  countryColumns,
  countryFormConfig,
  type Country,
} from "../data/countryData";import { message } from "antd";
import DynamicFormModal from "../components/form/DynamicForm";
import EditActionButton from "../components/table/EditActionButton";

 import type { CountryPayload } from "../data/countryData";


const CountryDetails = () => {

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: "",
  });

  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  const [openForm, setOpenForm] = useState(false);
const [formData, setFormData] = useState<any>(null);
const [editId, setEditId] = useState<number | null>(null);

  

  const fetchCountries = async () => {
    try {
      setLoading(true);

      const params: any = {};

      if (filters.search) {
        params.search = filters.search;
      }

      if (sortBy && sortDir) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }

      const res = await getCountryDetails({
        pageNo,
        pageSize,
        ...params,
      });

      const payload = res?.data || {};

      const list = payload?.content || [];

      const formattedData = list.map((item: Country, index: number) => ({
        ...item,
        modelNo: (pageNo - 1) * pageSize + index + 1,
      }));

      setData(formattedData);
      setTotal(payload?.totalElements || 0);
    } catch (error) {
      console.error("Failed to fetch countries", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCountries();
  }, [pageNo, pageSize, filters, sortBy, sortDir]);

const handleEdit = async (id: number) => {
  try {
    setLoading(true);

    const res = await getCountryById(id);

    const country = res?.data;

    setFormData({
      name: country?.name,
      code: country?.code,
    });

    setEditId(country?.id);
    setOpenForm(true);
  } catch {
    message.error("Failed to load country details");
  } finally {
    setLoading(false);
  }
};

  const handleAdd = () => {
    setEditId(null);
    setFormData(null);
    setOpenForm(true);
  };

  const renderActions = (row: Country) => (
    <EditActionButton
    onClick={() => row.id && handleEdit(row.id)}
  />
  );


const handleSubmit = async (values: any) => {
  try {
    const payload: CountryPayload = {
      name: values.name,
      code: values.code,
    };

    if (editId) {
      payload.id = editId;
    }

    const res = await createCountry(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Country saved successfully");

      setOpenForm(false);
      setFormData(null);
      setEditId(null);

      fetchCountries();
    } else {
      message.error(res?.message || "Failed to save country");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save country"
    );
  }
};
  return (
    <>
    <DataTable
      title="Country Details"
      description="Manage Countries"
      data={data}
      columns={countryColumns}
      loading={loading}
      search
      pagination
      sorting
      total={total}
      pageNo={pageNo}
      pageSize={pageSize}
      onPageChange={setPageNo}
      onPageSizeChange={setPageSize}
      searchValue={filters.search}
      onAdd={handleAdd}
      addButtonLabel="➕ Add Country"
      onSearch={(value) => {
        setPageNo(1);
        setFilters({
          search: value,
        });
      }}
      onSort={(column, direction) => {
        setPageNo(1);
        setSortBy(column);
        setSortDir(direction);
      }}
      actions={renderActions}
    />
    <DynamicFormModal
  open={openForm}
  onClose={() => {
    setOpenForm(false);
    setFormData(null);
    setEditId(null);
  }}
  fields={countryFormConfig}
  onSubmit={handleSubmit}
  title={editId ? "✏️ Edit Country" : "➕ Add Country"}
  initialValues={formData}
  columns={2}
/></>
  );
};

export default CountryDetails;
