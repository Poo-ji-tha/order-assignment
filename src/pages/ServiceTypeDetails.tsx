/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceTypeDetails.tsx file - screen used to manage service types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { Modal, message } from "antd";
import DataTable from "../components/table/DataTable";
import ExportButton from "../components/table/ExportButton";
import EditActionButton from "../components/table/EditActionButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import DynamicFormModal from "../components/form/DynamicForm";
import {
  getServiceTypeFormConfig,
  serviceTypeColumns,
} from "../data/serviceTypeData";
import type {
  ServiceType,
  ServiceTypeFormLookups,
} from "../data/serviceTypeData";
import {
  getServiceTypes,
  getServiceTypeById,
  createServiceType,
  listOfServiceTypes,
  exportServiceTypes,
} from "../services/serviceTypeApi";

/**
 * ServiceTypeDetails — master-data CRUD page for service types.
 *
 * Renders a paginated, searchable/sortable service-type list (getServiceTypes)
 * with status filtering. Supports Add/Edit via DynamicFormModal, lazily loading
 * productType / orderType / serviceCategory dropdown lookups (listOfServiceTypes)
 * and exporting all rows.
 */
const ServiceTypeDetails = () => {
  const [data, setData] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");
  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  // Dropdown lookups for productType / orderType / serviceCategory.
  // Sourced from /servicetype/list — loaded lazily the first time the user
  // opens the form, then cached.
  const [lookups, setLookups] = useState<ServiceTypeFormLookups>({
    productTypes: [],
    orderTypes: [],
    serviceCategories: [],
  });
  const [lookupsLoaded, setLookupsLoaded] = useState(false);

  /**
   * Both /servicetype/list and /servicetype/getbyid/:id return the same
   * three lookup arrays. This helper turns that shared shape into the
   * dropdown options the form expects.
   *
   * @param currentOrderType — the row being edited. If its orderType is
   *   inactive (and therefore filtered out of the dropdown), we push it
   *   back in so the current value still renders.
   */
  const buildLookups = (
    data: any,
    currentOrderType?: string,
  ): ServiceTypeFormLookups => {
    const productTypeList: string[] = data?.productTypeList ?? [];
    const serviceCategoryList: string[] = data?.serviceCategoryList ?? [];
    const orderTypeList: any[] = data?.orderTypeList ?? [];

    const orderTypes = orderTypeList
      .map((o) => ({ label: o.orderType, value: o.orderType }));

    // Make sure the current row's orderType is visible in the dropdown even
    // if it's been deactivated on the backend.
    if (
      currentOrderType &&
      !orderTypes.some((o) => o.value === currentOrderType)
    ) {
      orderTypes.push({ label: currentOrderType, value: currentOrderType });
    }

    return {
      productTypes: productTypeList.map((s) => ({ label: s, value: s })),
      serviceCategories: serviceCategoryList.map((s) => ({
        label: s,
        value: s,
      })),
      orderTypes,
    };
  };

  const loadLookups = async () => {
    try {
      const res = await listOfServiceTypes();
      setLookups(buildLookups(res?.data));
      setLookupsLoaded(true);
    } catch {
      message.error("Failed to load form options");
    }
  };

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

      const res = await getServiceTypes({ pageNo, pageSize, ...params });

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

  const handleAdd = async () => {
    setEditId(null);
    setFormData(null);
    if (!lookupsLoaded) await loadLookups();
    setOpenModal(true);
  };

  const handleEdit = async (id: number) => {
    try {
      setLoading(true);
      const res = await getServiceTypeById(id);
      // Response shape:
      //   { data: { serviceType: {...row}, productTypeList, serviceCategoryList, orderTypeList } }
      const data = res?.data ?? {};
      const row = data.serviceType ?? data; // fall back if shape ever flattens

      // Refresh the lookups from this same response — no extra round-trip,
      // and the dropdowns will always be in sync with the row being edited.
      setLookups(buildLookups(data, row?.orderType));
      setLookupsLoaded(true);

      setFormData({
        productType: row.productType,
        orderType: row.orderType,
        serviceType: row.serviceType,
        serviceCategory: row.serviceCategory,
        active: row.active ?? true,
      });
      setEditId(id);
      setOpenModal(true);
    } catch {
      message.error("Failed to load service type");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }),
      productType: values.productType,
      orderType: values.orderType,
      serviceType: values.serviceType,
      serviceCategory: values.serviceCategory,
      active: values.active ?? true,
    };

    const res = await createServiceType(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Saved");

      setOpenModal(false);
      setEditId(null);
      setFormData(null);

      fetchData();
    } else {
      message.error(res?.message || "Failed to save service type");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save service type"
    );
  }
};

  /* Toggle Active/Inactive — re-save the service type with `active` flipped. */
  const handleToggleStatus = (row: ServiceType) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    Modal.confirm({
      title: `${actionLabel} Service Type`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${row.serviceType}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res = await createServiceType({
            id: row.id,
            productType: row.productType,
            orderType: row.orderType,
            serviceType: row.serviceType,
            serviceCategory: row.serviceCategory,
            active: next,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          message.success(
            res?.message ||
              `${row.serviceType} marked ${next ? "Active" : "Inactive"}`,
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
        title="Service Type"
        description="Manage service types by product type, order type and category"
        data={data}
        columns={serviceTypeColumns}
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
        onStatusChange={handleStatusChange}
        searchValue={inputValue}
        statusValue={statusValue}
        onSort={handleSort}
        onAdd={handleAdd}
        addButtonLabel="➕ Add Service Type"
        toolbarActions={
          <ExportButton
            exporter={exportServiceTypes}
            baseFileName="service-types"
          />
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
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditId(null);
          setFormData(null);
        }}
        fields={getServiceTypeFormConfig(lookups)}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Service Type" : "➕ Add Service Type"}
        initialValues={formData}
      />
    </>
  );
};

export default ServiceTypeDetails;
