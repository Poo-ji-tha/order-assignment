/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceClassificationDetails.tsx file - screen used to manage service classifications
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
  getServiceClassificationDetails,
  saveServiceClassification,
} from "../services/serviceClassificationApi";
import { listOfOrderTypes } from "../services/orderTypeApi";
import {
  serviceClassificationColumns,
  getServiceClassificationFormConfig,
  type ServiceClassification,
  type ServiceClassificationPayload,
} from "../data/serviceClassificationData";

/**
 * ServiceClassificationDetails
 * ----------------------------
 * Screen for managing service classifications: a paged, searchable table
 * with Add and Edit, and a popup form for saving a classification.
 *
 * @returns the Service Classification table and its Add/Edit form.
 */
const ServiceClassificationDetails = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [pageNo, setPageNo] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: "",
  });

  const [orderTypes, setOrderTypes] = useState<{ label: string; value: number }[]>([]);

  const [openForm, setOpenForm] = useState(false);
  const [formData, setFormData] = useState<any>(null);
  const [editId, setEditId] = useState<number | null>(null);

  /* Order Type dropdown options — reuses the shared order type list. */
  useEffect(() => {
    /**
     * loadOrderTypes
     * --------------
     * Fills the Order Type dropdown from the shared order type list.
     * Shows an error message if the list cannot be loaded.
     */
    const loadOrderTypes = async () => {
      try {
        const res = await listOfOrderTypes();
        const list = res?.data?.content || [];

        setOrderTypes(
          list.map((item: any) => ({
            label: item.orderType,
            value: item.id,
          })),
        );
      } catch {
        message.error("Failed to load order types");
      }
    };

    loadOrderTypes();
  }, []);

  /**
   * fetchServiceClassifications
   * ---------------------------
   * Loads the current page of classifications for the table, using the
   * search text and sort column/direction from the state.
   */
  const fetchServiceClassifications = async () => {
    try {
      setLoading(true);

      const params: any = {};

      if (filters.search) {
        params.search = filters.search;
      }

      const res = await getServiceClassificationDetails({
        pageNo,
        pageSize,
        ...params,
      });

      const payload = res?.data || {};
      const list = payload?.content || [];

      setData(list);
      setTotal(payload?.totalElements || 0);
    } catch (error) {
      console.error("Failed to fetch service classifications", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServiceClassifications();
  }, [pageNo, pageSize, filters]);

  /**
   * handleEdit
   * ----------
   * Opens the form pre-filled from a table row. Uses the row already loaded,
   * so no extra request is made.
   *
   * @param row the classification row whose Edit button was pressed.
   */
  const handleEdit = (row: ServiceClassification) => {
    setFormData({
      orderTypeId:
        typeof row.orderType === "object" ? row.orderType?.id : undefined,
      classificationName: row.classificationName,
      active: row.active,
    });
    setEditId(row.id);
    setOpenForm(true);
  };

  /**
   * handleAdd
   * ---------
   * Opens an empty form to create a new classification.
   */
  const handleAdd = () => {
    setEditId(null);
    setFormData(null);
    setOpenForm(true);
  };

  /**
   * renderActions
   * -------------
   * Builds the per-row action buttons for the table.
   *
   * @param row the classification row the buttons belong to.
   * @returns the Edit button for that row.
   */
  const renderActions = (row: ServiceClassification) => (
    <EditActionButton onClick={() => handleEdit(row)} />
  );

  /**
   * handleSubmit
   * ------------
   * Saves the form. Sends an id only when editing, then closes the form and
   * reloads the table on success. Shows the backend message on failure.
   *
   * @param values the form values: orderTypeId, classificationName and active.
   */
  const handleSubmit = async (values: any) => {
    try {
      const payload: ServiceClassificationPayload = {
        id: editId ?? null,
        orderType: { id: values.orderTypeId },
        classificationName: values.classificationName,
        active: values.active,
      };

      const res = await saveServiceClassification(payload);

      if (res?.status === "OK") {
        message.success(res?.message || "Service classification saved successfully");

        setOpenForm(false);
        setFormData(null);
        setEditId(null);

        fetchServiceClassifications();
      } else {
        message.error(res?.message || "Failed to save service classification");
      }
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to save service classification",
      );
    }
  };

  return (
    <>
      <DataTable
        title="Service Classification"
        description="Manage Service Classifications"
        data={data}
        columns={serviceClassificationColumns}
        loading={loading}
        search
        pagination
        total={total}
        pageNo={pageNo}
        pageSize={pageSize}
        onPageChange={setPageNo}
        onPageSizeChange={setPageSize}
        searchValue={filters.search}
        onAdd={handleAdd}
        addButtonLabel="➕ Add Service Classification"
        onSearch={(value) => {
          setPageNo(1);
          setFilters({ search: value });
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
        fields={getServiceClassificationFormConfig(orderTypes, editId !== null)}
        onSubmit={handleSubmit}
        title={editId ? "✏️ Edit Service Classification" : "➕ Add Service Classification"}
        initialValues={formData}
        columns={2}
      />
    </>
  );
};

export default ServiceClassificationDetails;
