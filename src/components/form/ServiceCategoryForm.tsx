/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceCategoryForm.tsx file - add / edit popup for a service category
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ServiceCategoryForm.tsx — Add/Edit modal for a Service Category.
 *
 * Wraps DynamicFormModal with cascading dropdowns: partner → order type →
 * partner-order mapping, plus a service-category list. Loads options and (in
 * edit mode) prefills via getServiceCategoryById, then submits the mapping id +
 * category/priority through createServiceCategory. antd message for feedback.
 */
import { useEffect, useState } from "react";
import { message } from "antd";
import DynamicFormModal from "./DynamicForm";
import { getServiceCategoryFormConfig } from "../../data/serviceCategoryData";
import {
  createServiceCategory,
  listOfOrderTypes,
  listOfPlPartners,
  listOfServiceCategories,
  getPartnerOrderTypeMapping,
  getServiceCategoryById,
  getGeneralPriorityList ,
} from "../../services/serviceCategoryApi";

import  {listOfCategoryTypesByOrderType} from "../../services/serviceCategoryApi";

type Props = {
  open: boolean;
  editId: number | null;
  onClose: () => void;
  onSuccess: () => void;
};

const ServiceCategoryModal = ({ open, editId, onClose, onSuccess }: Props) => {
  const [partners, setPartners] = useState<any[]>([]);
  const [orderTypes, setOrderTypes] = useState<any[]>([]);
  const [serviceCategories, setServiceCategories] = useState<
    { label: string; value: string }[]
  >([]);
  const [formData, setFormData] = useState<any>({});
  const [, setLoading] = useState(false);
const [priorityOptions, setPriorityOptions] = useState<
  { label: string; value: number }[]
>([]);

useEffect(() => {
  const loadPriorities = async () => {
    try {
      const res = await getGeneralPriorityList();

      const list = res?.data || [];

      setPriorityOptions(
        list.map((item: number) => ({
          label: item.toString(),
          value: item,
        })),
      );
    } catch (err) {
      console.error("Failed to load priorities", err);
    }
  };

  loadPriorities();
}, []);


useEffect(() => {
  if (!open) {
    setFormData({});
    setOrderTypes([]);
    return;
  }

  if (!editId) {
    setFormData({});
    setOrderTypes([]);
  }
}, [open, editId]);
  /* ================= FETCH PARTNERS + SERVICE CATEGORIES ================= */
  useEffect(() => {
    const fetchPartners = async () => {
      try {
        const res = await listOfPlPartners();
        const data = res?.data?.data || res?.data;

        setPartners(
          data.map((item: any) => ({
            label: item.name,
            value: item.id,
          })),
        );
      } catch {
        message.error("Failed to load partners");
      }
    };

    /* Service Category options come from /servicecategory/list, which returns
     * { data: { ServiceCategoryArrayList: ["Basic", "Complex", ...] } }. */
    const fetchServiceCategories = async () => {
      try {
        const res = await listOfServiceCategories();
        const list: string[] =
          res?.data?.ServiceCategoryArrayList ||
          res?.data?.serviceCategoryArrayList ||
          res?.data?.data ||
          res?.data ||
          [];

        setServiceCategories(
          (Array.isArray(list) ? list : [])
            .filter(Boolean)
            .map((c) => ({ label: c, value: c })),
        );
      } catch {
        message.error("Failed to load service categories");
      }
    };

    fetchPartners();
    fetchServiceCategories();
  }, []);

  /* ================= PARTNER CHANGE ================= */
  const handlePartnerChange = async (partnerId: number) => {
    try {
      setFormData((prev: any) => ({
        ...prev,
        partnerId,
        orderId: null, // reset
        partnerOrderMapping: null,
      }));

      const res = await listOfOrderTypes(partnerId);
      const data = res?.data?.data || res?.data;

      setOrderTypes(
        data.map((item: any) => ({
          label: item.orderType,
          value: item.id,
        })),
      );
    } catch {
      message.error("Failed to load order types");
    }
  };

  /* ================= ORDER TYPE CHANGE ================= */
  const handleOrderTypeChange = async (orderId: number, form: any) => {
  try {
    const partnerId = form.partnerId;

    const [categoryRes, mappingRes] = await Promise.all([
      listOfCategoryTypesByOrderType(orderId),
      getPartnerOrderTypeMapping(partnerId, orderId),
    ]);

    const categoryTypes = categoryRes?.data || [];

    setServiceCategories(
      categoryTypes.map((item: any) => ({
        label: item.name,
        value: item.id,
      }))
    );

    const mapping = mappingRes?.data?.data || mappingRes?.data;

    setFormData((prev: any) => ({
      ...prev,
      orderId,
      categoryTypeId: undefined, // reset previous selection
      partnerOrderMapping: mapping,
    }));
  } catch {
    message.error("Failed to fetch order type details");
  }
};

  /* ================= SUBMIT ================= */
  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      id: values.serviceCategoryId ?? null,
      partnerOrderMapping: {
        id: values.partnerOrderMapping.id,
      },
      categoryType: {
        id: values.categoryTypeId,
      },
      generalPriority: Number(values.generalPriority),
      active: values.active ?? true,
    };

    const res = await createServiceCategory(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Service category saved successfully");

      setFormData({});
      setOrderTypes([]);

      onClose();
      onSuccess();
    } else {
      message.error(res?.message || "Failed to save service category");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save service category"
    );
  }
};
  useEffect(() => {
    if (!editId) return;

    const fetchById = async () => {
      try {
        setLoading(true);

        const res = await getServiceCategoryById(editId);
        const data = res?.data?.data || res?.data;

        const service = data?.serviceCategory;

        const partnerId = service?.partnerOrderMapping?.partner?.id;
        const orderId = service?.partnerOrderMapping?.sfdcOrder?.id;

        // ✅ STEP 1: FETCH ORDER TYPES (important for dropdown)
        let orderTypeOptions: any[] = [];

       if (partnerId) {
        const orderRes = await listOfOrderTypes(partnerId);
        const orderData = orderRes?.data?.data || orderRes?.data;

        orderTypeOptions = orderData.map((item: any) => ({
          label: item.orderType,
          value: item.id,
        }));

        setOrderTypes(orderTypeOptions);

        // Load category types for the selected order type
        if (orderId) {
          const categoryRes = await listOfCategoryTypesByOrderType(orderId);

          const categoryTypes = categoryRes?.data || [];

          setServiceCategories(
            categoryTypes.map((item: any) => ({
              label: item.name,
              value: item.id,
            }))
          );
        }
      }

        // ✅ STEP 2: SET FORM DATA
        setFormData({
          serviceCategoryId: service?.id,
          partnerId,
          orderId,
          categoryTypeId: service?.categoryType?.id,
          generalPriority: service?.generalPriority,
          active: service?.active,

          // ✅ IMPORTANT: hidden mapping
          partnerOrderMapping: service?.partnerOrderMapping,
        });
      } catch (err: any) {
        message.error(err?.response?.data?.message || "Error");
      } finally {
        setLoading(false);
      }
    };

    fetchById();
  }, [editId]);

  const handleClose = () => {
  setFormData({});
  setOrderTypes([]);
  onClose();
};
  return (
    <DynamicFormModal
      open={open}
        onClose={handleClose}
      fields={
        getServiceCategoryFormConfig(
          partners,
          orderTypes,
          handlePartnerChange,
          handleOrderTypeChange,
          formData,
          serviceCategories,
           priorityOptions,
           !!editId,
        ) as any
      }
      onSubmit={handleSubmit}
      title="➕ Add Service Category"
      initialValues={formData}
    />
  );
};

export default ServiceCategoryModal;
