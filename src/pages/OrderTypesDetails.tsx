/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  OrderTypesDetails.tsx file - screen used to manage order types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * OrderTypesDetails — master-data CRUD page for order types.
 *
 * Renders a paginated, searchable/sortable order-type list (getOrderTypes)
 * with active/inactive status filtering. Supports Add/Edit via DynamicFormModal
 * (createOrderType), status toggling, and navigation into row detail.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal, message } from "antd";
import DataTable from "../components/table/DataTable";
import type { OrderType } from "../data/orderTypeData";
import { orderTypeColumns } from "../data/orderTypeData";
import EditActionButton from "../components/table/EditActionButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import DynamicFormModal from "../components/form/DynamicForm";
import { OrderTypeFormConfig } from "../data/orderTypeData";

import {
  getOrderTypes,
  getOrderTypeById,
  createOrderType,
} from "../services/orderTypeApi";

/* ================= COMPONENT ================= */
const OrderTypes = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<OrderType[]>([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");
  const [sortBy, setSortBy] = useState("orderType");
  const [sortDir, setSortDir] = useState("desc");
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>(null);

  /* ================= FETCH API ================= */
  const fetchOrderTypes = async () => {
    try {
      setLoading(true);

      const params: any = {};
      if (searchValue) params.search = searchValue;

      const res = await getOrderTypes({
        pageNo,
        pageSize,
        ...params,
        sortBy,
        sortDir, // 🔥 send to API
      });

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
  useEffect(() => {
    fetchOrderTypes();
  }, [pageNo, pageSize, searchValue, sortBy, sortDir]);

  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }),
      orderType: values.orderType,
      sfdcCondition: values.sfdcCondition,
      active: values.active ?? true,
    };

    const res: any = await createOrderType(payload);

    // Show success message returned by API
    message.success(res?.message);

    setOpenModal(false);
    setEditId(null);
    setFormData(null);

    fetchOrderTypes();
  } catch (err: any) {
    message.error(err?.response?.data?.message || "Something went wrong");
  }
};

  /* Toggle Active/Inactive — re-save the order type with `active` flipped. */
  const handleToggleStatus = (row: OrderType) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";
    Modal.confirm({
      title: `${actionLabel} Order Type`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${row.orderType}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res: any = await createOrderType({
            id: row.id,
            orderType: row.orderType,
            sfdcCondition: row.sfdcCondition,
            active: next,
          });
          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }
          // Show success message returned by API
          message.success(res?.message);
          fetchOrderTypes();
        } catch (err: any) {
          message.error(err?.response?.data?.message || "Something went wrong");
        }
      },
    });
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

      const res = await getOrderTypeById(id);
      const data = res?.data?.data || res?.data || res;

      setFormData({
        orderType: data.orderType,
        sfdcCondition: data.sfdcCondition,
        active: data.active,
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
        title="Order Types"
        data={data}
        columns={orderTypeColumns}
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
        onStatusChange={handleStatusChange}
        searchValue={inputValue}
        onSort={handleSort}
        statusValue={statusValue}
        onAdd={() => {
          setEditId(null);
          setFormData(null);
          setOpenModal(true);
        }}
        addButtonLabel="➕ Add Order Type"
        actions={(row) => (
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="px-2 py-1 rounded-md bg-white border-2 text-black text-xs hover:bg-gray-200"
              onClick={() => navigate("/algorithm-profiles")}
            >
              Profile
            </button>
            <EditActionButton onClick={() => handleEdit(row.id)} />
            <StatusToggleButton
              active={row.active}
              onClick={() => handleToggleStatus(row)}
            />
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
        fields={OrderTypeFormConfig}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Order Type" : "➕ Add Order Type"}
        initialValues={formData}
      />
    </>
  );
};

export default OrderTypes;
