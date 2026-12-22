/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  PostalCodeDetails.tsx file - screen used to manage postal codes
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
  getPostalCodeDetails,
  getPostalCodeById,
  savePostalCode,
} from "../services/postalCode";

import { getCountryList } from "../services/countryApi";
import { getStateList } from "../services/stateApi";
import { getCityList } from "../services/cityApi";

import {
  postalCodeColumns,
  getPostalCodeFormConfig,
} from "../data/postalCodeData";

const PostalCodeDetails = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");

  // No sort until the user clicks a header — then the API drives the order.
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  const [openForm, setOpenForm] = useState(false);
  const [formData, setFormData] = useState<any>(null);
  const [editId, setEditId] = useState<number | null>(null);

  const [countries, setCountries] = useState<any[]>([]);
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);

  /* ================= DROPDOWNS ================= */

  const loadCountries = async () => {
    try {
      const res = await getCountryList();

      const list = res?.data || [];

      setCountries(
        list.map((item: any) => ({
          label: item.name,
          value: item.id,
        }))
      );
    } catch {
      message.error("Failed to load countries");
    }
  };

  const loadStates = async (countryId: number) => {
    try {
      const res = await getStateList(countryId);

      const list = res?.data || [];

      setStates(
        list.map((item: any) => ({
          label: item.name,
          value: item.id,
        }))
      );
    } catch {
      message.error("Failed to load states");
    }
  };

  const loadCities = async (stateId: number) => {
    try {
      const res = await getCityList(stateId);

      const list = res?.data || [];

      setCities(
        list.map((item: any) => ({
          label: item.name,
          value: item.id,
        }))
      );
    } catch {
      message.error("Failed to load cities");
    }
  };

  /* ================= TABLE ================= */

  const fetchPostalCodes = async () => {
  try {
    setLoading(true);

    const res = await getPostalCodeDetails({
      pageNo: pageNo, // only if backend is 0-based
      pageSize,
      search,
      sortBy,
      sortDir,
    });

    const payload = res?.data || {};

    setData(payload.content || []);
    setTotal(payload.totalElements || 0);
  } catch {
    message.error("Failed to fetch postal codes");
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchPostalCodes();
  }, [pageNo, pageSize, search, sortBy, sortDir]);

  useEffect(() => {
    loadCountries();
  }, []);

  /* ================= ADD ================= */

  const handleAdd = () => {
    setEditId(null);
    setFormData(null);
    setStates([]);
    setCities([]);
    setOpenForm(true);
  };

  /* ================= EDIT ================= */

  const handleEdit = async (id: number) => {
    try {
      setLoading(true);

      const res = await getPostalCodeById(id);

      const postal = res?.data;

      if (!postal) return;

      await loadStates(postal.countryId);
      await loadCities(postal.stateId);

      setFormData({
        countryId: postal.countryId,
        stateId: postal.stateId,
        cityId: postal.cityId,
        zipCode: postal.zipCode,
        latitude: postal.latitude,
        longitude: postal.longitude,
      });

      setEditId(postal.id);
      setOpenForm(true);
    } catch {
      message.error("Failed to load postal code");
    } finally {
      setLoading(false);
    }
  };

  /* ================= SAVE ================= */
const handleSubmit = async (values: any) => {
  try {
    const payload = {
      id: editId ?? null,
      zipCode: values.zipCode,
      latitude: values.latitude,
      longitude: values.longitude,
      cityId: values.cityId,
      stateId: values.stateId,
      countryId: values.countryId,
    };

    const res = await savePostalCode(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Postal code saved successfully");

      setOpenForm(false);
      setEditId(null);
      setFormData(null);

      fetchPostalCodes();
    } else {
      message.error(res?.message || "Failed to save postal code");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save postal code"
    );
  }
};

  /* ================= CASCADE ================= */

  const handleCountryChange = async (countryId: number) => {
  setFormData((prev: any) => ({
    ...prev,
    countryId,
    stateId: undefined,
  }));

  setStates([]);

  await loadStates(countryId);
};

  const handleStateChange = async (stateId: number) => {
    setFormData((prev: any) => ({
      ...prev,
      stateId,
      cityId: undefined,
    }));

    setCities([]);

    await loadCities(stateId);
  };

  /* ================= UI ================= */

  return (
    <>
      <DataTable
        title="Postal Code Details"
        description="Manage Postal Codes"
        data={data}
        columns={postalCodeColumns}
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
        onSearch={(value) => {
          setPageNo(1);
          setSearch(value);
        }}
        onSort={(column, direction) => {
          setPageNo(1);
          setSortBy(column);
          setSortDir(direction);
        }}
        onAdd={handleAdd}
        addButtonLabel="➕ Add Postal Code"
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
  fields={getPostalCodeFormConfig(
    countries,
    states,
    cities,
    handleCountryChange,
    handleStateChange
  )}
  onSubmit={handleSubmit}
  title={
    editId
      ? "✏️ Edit Postal Code"
      : "➕ Add Postal Code"
  }
  initialValues={formData}
  columns={2}
/>
    </>
  );
};

export default PostalCodeDetails;