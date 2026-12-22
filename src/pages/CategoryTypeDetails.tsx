/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  CategoryTypeDetails.tsx file - screen used to manage service category types
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
import { useEffect, useState } from "react";
import { message, Modal } from "antd";
import DataTable from "../components/table/DataTable";
import EditActionButton from "../components/table/EditActionButton";
import StatusToggleButton from "../components/table/StatusToggleButton";
import DynamicFormModal from "../components/form/DynamicForm";
import {
  getCategoryTypes,
  createCategoryType,
  getCategoryTypeById,
} from "../services/serviceCategoryApi";
import {
  categoryTypeColumns,
  getCategoryTypeFormConfig,
} from "../data/serviceCategoryData";
import { listOfOrderTypes } from "../services/orderTypeApi";

interface CategoryType {
  id: number;
  name: string;
  orderType: {
    id: number;
    orderType: string;
  };
  active: boolean;
}

const CategoryTypeDetails = () => {
  const [data, setData] = useState<CategoryType[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [inputValue, setInputValue] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [statusValue, setStatusValue] = useState("all");

  const [sortBy, setSortBy] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState<Partial<CategoryType> | null>(null);

  const [orderTypes, setOrderTypes] = useState<{ label: string; value: number }[]>([]);
  const fetchData = async () => {
    try {
      setLoading(true);

      const params: Record<string, any> = {};
      if (searchValue) params.search = searchValue;
      if (sortBy && sortDir) {
        params.sortBy = sortBy;
        params.sortDir = sortDir;
      }

      const res = await getCategoryTypes({ pageNo, pageSize, ...params });

      const list = res?.data?.content ?? res?.data?.data ?? res?.data ?? [];
      const totalCount =
        res?.data?.totalElements ?? res?.data?.total ?? list.length;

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

  useEffect(() => {
    (async () => {
      try {
        const res = await listOfOrderTypes();
        const list = res?.data?.data || res?.data?.content || res?.data || [];
        setOrderTypes(
          list.map((o: any) => ({ label: o.orderType, value: o.id })),
        );
      } catch {
        /* silent */
      }
    })();
  }, []);

  const handlePageSizeChange = (size: number) => {
    setPageNo(1);
    setPageSize(size);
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

  // DataTable passes the column's `name` (e.g. "name", "orderType", "active")
  // instead of its display header text.
  const handleSort = (name: string, dir: string) => {
    setPageNo(1);
    setSortBy(name);
    setSortDir(dir);
  };

  const handleEdit = async (row: CategoryType) => {
    try {
      const res = await getCategoryTypeById(row.id);
      const item = res?.data ?? row;

      setFormData({
        id: item.id,
        name: item.name,
        active: item.active,
        orderType: item.orderType?.id,
      });
    } catch {
      setFormData(row);
    }

    setEditId(row.id);
    setOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const payload = {
        id: editId ?? null,
        name: values.name,
        active: values.active,
        orderType: {
          id: values.orderType,
        },
      };

      const res = await createCategoryType(payload);

      if (res?.status === "OK") {
        message.success(
          res?.message ||
            (editId ? "Category type updated." : "Category type created."),
        );

        setOpen(false);
        setEditId(null);
        setFormData(null);
        fetchData();
      } else {
        message.error(res?.message || "Failed to save category type");
      }
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to save category type",
      );
    }
  };

  const handleToggleStatus = (row: CategoryType) => {
    const next = !row.active;
    const actionLabel = next ? "Activate" : "Deactivate";

    Modal.confirm({
      title: `${actionLabel} Category Type`,
      content: `Are you sure you want to ${actionLabel.toLowerCase()} "${row.name}"?`,
      okText: actionLabel,
      cancelText: "Cancel",
      okButtonProps: next ? undefined : { danger: true },
      onOk: async () => {
        try {
          const res = await createCategoryType({
            id: row.id,
            name: row.name,
            active: next,
            orderType: {
              id: row.orderType?.id,
            },
          });

          if (res?.status === "BAD_REQUEST") {
            message.error(res.message);
            return;
          }

          message.success(
            res?.message ?? `${row.name} marked ${next ? "Active" : "Inactive"}`,
          );
          fetchData();
        } catch (err: any) {
          message.error(err?.response?.data?.message ?? "Something went wrong");
        }
      },
    });
  };

  return (
    <>
      <DataTable
        title="Category Type"
        data={data}
        columns={categoryTypeColumns}
        loading={loading}
        search
        pagination
        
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
          setFormData(null);
          setOpen(true);
        }}
        addButtonLabel="➕ Add Category Type"
        actions={(row) => (
          <div className="flex items-center gap-2">
            <EditActionButton onClick={() => handleEdit(row)} />
            <StatusToggleButton
              active={row.active}
              onClick={() => handleToggleStatus(row)}
            />
          </div>
        )}
      />

      <DynamicFormModal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditId(null);
          setFormData(null);
        }}
        fields={getCategoryTypeFormConfig(orderTypes, !!editId)}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Category Type" : "➕ Add Category Type"}
        initialValues={formData}
        columns={2}
      />
    </>
  );
};

export default CategoryTypeDetails;