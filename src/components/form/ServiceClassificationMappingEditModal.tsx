/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceClassificationMappingEditModal.tsx file - edit the status of one classification mapping
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ServiceClassificationMappingEditModal — edits one mapping row.
 *
 * Partner, order type and classification are read-only. Only the Status
 * checkbox can change. The backend has no single-row update, so Save sends the
 * whole enabled set for the partner-order mapping, with this classification
 * added or removed.
 */
import { useEffect, useState } from "react";
import { Checkbox, Input, Modal, message } from "antd";

import {
  getClassificationChecklist,
  getClassificationMappingById,
  saveClassificationMapping,
  type ClassificationChecklistItem,
} from "../../services/serviceClassificationMappingApi";

type Props = {
  /** Id of the mapping row to edit; null keeps the modal closed. */
  mappingId: number | null;
  onClose: () => void;
  onSaved: () => void;
};

type MappingDetail = {
  partnerOrderMappingId: number;
  serviceClassificationId: number;
  partnerName: string;
  orderTypeName: string;
  classificationName: string;
};

/**
 * ServiceClassificationMappingEditModal
 * -------------------------------------
 * Popup for editing one mapping row. Partner, order type and classification
 * are read-only; only the Status checkbox can change.
 *
 * @param mappingId id of the mapping row to edit; null keeps the popup closed.
 * @param onClose   called when the popup closes without saving.
 * @param onSaved   called after a successful save, so the caller can reload.
 * @returns the edit popup with its read-only fields and Status checkbox.
 */
const ServiceClassificationMappingEditModal = ({ mappingId, onClose, onSaved }: Props) => {
  const [detail, setDetail] = useState<MappingDetail | null>(null);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  /* Load the row each time the modal opens. */
  useEffect(() => {
    if (mappingId === null) return;

    /**
     * loadMapping
     * -----------
     * Loads the mapping row by id and fills the read-only fields and the
     * Status checkbox. Shows an error message if the row cannot be loaded.
     */
    const loadMapping = async () => {
      try {
        setLoading(true);
        setDetail(null);

        const res = await getClassificationMappingById(mappingId);
        const row = res?.data?.data || res?.data;
        const partnerOrderMapping = row?.partnerOrderMapping;
        const classification = row?.serviceClassification;

        setDetail({
          partnerOrderMappingId: partnerOrderMapping?.id,
          serviceClassificationId: classification?.id,
          partnerName: partnerOrderMapping?.partner?.name ?? "",
          orderTypeName:
            partnerOrderMapping?.sfdcOrder?.orderType ??
            classification?.orderType?.orderType ??
            "",
          classificationName: classification?.classificationName ?? "",
        });
        setActive(Boolean(row?.active));
      } catch {
        message.error("Failed to load classification mapping");
      } finally {
        setLoading(false);
      }
    };

    loadMapping();
  }, [mappingId]);

  /**
   * handleSave
   * ----------
   * Saves the Status change. Reads the current checklist, keeps every other
   * enabled classification, adds or removes this one, then saves the full set.
   * Closes the popup and calls onSaved on success.
   */
  const handleSave = async () => {
    if (!detail) return;

    try {
      setSaving(true);

      const checklistRes = await getClassificationChecklist(detail.partnerOrderMappingId);
      const list: ClassificationChecklistItem[] =
        checklistRes?.data?.data || checklistRes?.data || [];

      const otherEnabledIds = list
        .filter((item) => item.enabled && item.serviceClassificationId !== detail.serviceClassificationId)
        .map((item) => item.serviceClassificationId);

      const classificationIds = active
        ? [...otherEnabledIds, detail.serviceClassificationId]
        : otherEnabledIds;

      const res = await saveClassificationMapping(detail.partnerOrderMappingId, classificationIds);

      if (res?.status === "OK") {
        message.success(res?.message || "Classification mapping saved");
        onSaved();
        onClose();
      } else {
        message.error(res?.message || "Failed to save classification mapping");
      }
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to save classification mapping",
      );
    } finally {
      setSaving(false);
    }
  };

  /**
   * readonlyField
   * -------------
   * Builds one labelled, disabled text input.
   *
   * @param label the caption shown above the input.
   * @param value the text to show.
   * @returns the labelled read-only input.
   */
  const readonlyField = (label: string, value: string) => (
    <div>
      <div className="mb-1 text-sm font-medium">{label}</div>
      <Input value={value} disabled />
    </div>
  );

  return (
    <Modal
      open={mappingId !== null}
      title="✏️ Edit Classification Mapping"
      onCancel={onClose}
      onOk={handleSave}
      okText="Save"
      okButtonProps={{ disabled: loading || !detail }}
      confirmLoading={saving}
      width={480}
    >
      <div className="flex flex-col gap-4">
        {readonlyField("3PL Partner", detail?.partnerName ?? "")}
        {readonlyField("Order Type", detail?.orderTypeName ?? "")}
        {readonlyField("Classification", detail?.classificationName ?? "")}

        <Checkbox
          checked={active}
          disabled={loading || !detail}
          onChange={(e) => setActive(e.target.checked)}
        >
          Active
        </Checkbox>
      </div>
    </Modal>
  );
};

export default ServiceClassificationMappingEditModal;
