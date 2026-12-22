/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CityDetails.tsx file - screen used to manage cities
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
  getCityDetails,
  getCityById,
  saveCity,
} from "../services/cityApi";

import { getCountryList } from "../services/countryApi";
import { getStateList } from "../services/stateApi";

import {
  cityColumns,
  getCityFormConfig,
} from "../data/cityData";

const CityDetails = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");

  const [openForm, setOpenForm] = useState(false);
  const [formData, setFormData] = useState<any>(null);
  const [editId, setEditId] = useState<number | null>(null);

  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);

  const [sortBy, setSortBy] = useState<string | null>(null);
const [sortDir, setSortDir] = useState<string | null>(null);

  const loadCountries = async () => {
    const res = await getCountryList();

    setCountries(
      (res?.data ).map((c: any) => ({
        label: c.name,
        value: c.id,
      }))
    );
  };

 const loadStates = async (countryId: number) => {
  try {
    const res = await getStateList(countryId);

    setStates(
      (res?.data || []).map((s: any) => ({
        label: s.name,
        value: s.id,
      }))
    );
  } catch {
    message.error("Failed to load states");
  }
};

 const fetchCities = async () => {
  try {
    setLoading(true);

    const res = await getCityDetails({
      pageNo: pageNo , // if backend uses 0-based pagination
      pageSize,
      search,
      sortBy,
      sortDir,
    });

    const payload = res?.data || {};

    setData(payload.content || []);
    setTotal(payload.totalElements || 0);
  } catch {
    message.error("Failed to load cities");
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchCities();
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
      const res = await getCityById(id);

      const city = res?.data;

      await loadStates(city.countryId);

      setFormData({
        countryId: city.countryId,
        stateId: city.stateId,
        name: city.name,
      });

      setEditId(city.id);

      setOpenForm(true);
    } catch {
      message.error("Failed to load city");
    }
  };

 const handleSubmit = async (values: any) => {
  try {
    const payload = {
      id: editId ?? null,
      name: values.name,
      stateId: values.stateId,
      countryId: values.countryId,
    };

    const res = await saveCity(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Saved");

      setOpenForm(false);
      setEditId(null);
      setFormData(null);

      fetchCities();
    } else {
      message.error(res?.message || "Failed to save city");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save city"
    );
  }
};
const handleCountryChange = async (countryId: number) => {
  setFormData((prev: any) => ({
    ...prev,
    countryId,
    stateId: undefined,
  }));

  setStates([]);

  await loadStates(countryId);
};
  return (
    <>
      <DataTable
        title="City Details"
        description="Manage Cities"
        data={data}
        columns={cityColumns}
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
        addButtonLabel="➕ Add City"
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
       fields={getCityFormConfig(
          countries,
          states,
          handleCountryChange
        )}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit City" : "➕ Add City"}
        initialValues={formData}
        columns={2}
      />
    </>
  );
};

export default CityDetails;