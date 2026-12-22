/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ThreePlPartnerForm.tsx file - add / edit popup for a 3PL partner
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ThreePlPartnerForm.tsx — Add/Edit modal for a 3PL Partner.
 *
 * Wraps the reusable DynamicFormModal: prefills via getThreePLPartnerById when
 * an editId is supplied, otherwise runs in add mode. A single createThreePLPartner
 * API handles both create and update; success/error feedback is shown via antd
 * message, then onSuccess refreshes the parent table.
 */

import { useEffect, useState } from "react";
import { message } from "antd";
import DynamicFormModal from "./DynamicForm";
import { getThreePlPartnerFormConfig } from "../../data/threePlPartnerData";
import {
  createThreePLPartner,
  getThreePLPartnerById,
} from "../../services/threePlPartnerApi";

type Props = {
  open: boolean;         // controls modal visibility
  editId: number | null; // if present → edit mode, else add mode
  onClose: () => void;   // closes modal
  onSuccess: () => void; // callback to refresh table after success
};

const ThreePLPartnerFormModal = ({
  open,
  editId,
  onClose,
  onSuccess,
}: Props) => {
  /**
   * ===============================
   * STATE MANAGEMENT
   * ===============================
   */

  // Holds form values for edit mode (prefill)
  const [formData, setFormData] = useState<any>(null);

  // Loader state for API calls
  const [, setLoading] = useState(false);

  /**
   * ===============================
   * EFFECT: FETCH DATA FOR EDIT
   * ===============================
   * 
   * Runs when editId changes.
   * - If editId exists → fetch partner details
   * - Prefill form with API response
   */
  useEffect(() => {
  if (!open) return;

  // Add Mode
  if (!editId) {
    setFormData(null);
    return;
  }

  const fetchById = async () => {
    try {
      setLoading(true);

      const res = await getThreePLPartnerById(editId);
      const data = res?.data?.data || res?.data;

      setFormData({
        name: data.name,
        partnerType: data.partnerType,
        active: data.active,
      });
    } catch (err: any) {
      message.error(err?.response?.data?.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  fetchById();
}, [open, editId]);

  /**
   * ===============================
   * SUBMIT HANDLER
   * ===============================
   * 
   * Handles both:
   * - Create (no editId)
   * - Update (with editId)
   * 
   * Steps:
   * 1. Build payload
   * 2. Call API
   * 3. Handle backend response
   * 4. Show success/error message
   * 5. Close modal & refresh table
   */
  const handleSubmit = async (values: any) => {
  try {
    const payload = {
      ...(editId && { id: editId }), // include id only in edit mode
      name: values.name,
      partnerType: values.partnerType,
      active: values.active ?? true,
    };

    const res = await createThreePLPartner(payload);

    if (res?.status === "OK") {
      message.success(res?.message || "Success");

      // Close modal after success
      onClose();

      // Refresh table data
      onSuccess();
    } else {
      message.error(res?.message || "Failed to save 3PL Partner");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save 3PL Partner"
    );
  }
};

  /**
   * ===============================
   * RENDER
   * ===============================
   * 
   * Uses reusable DynamicFormModal component
   */
  return (
    <DynamicFormModal
  key={editId ?? "new"}
  open={open}
  onClose={onClose}
  fields={getThreePlPartnerFormConfig()}
  onSubmit={handleSubmit}
  title={editId ? "✏️ Edit Partner" : "➕ Add Partner"}
  initialValues={formData}
/>
  );
};

export default ThreePLPartnerFormModal;