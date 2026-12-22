/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  ServiceClassificationMappingModal.tsx file - check/uncheck list of classifications for a partner and order type
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * ServiceClassificationMappingModal — lists every classification for one
 * partner + order type as a checkbox list, and saves the ticked set.
 *
 * Used in two ways by the Classification Mapping page:
 *   - Add / Edit: partner and order type can be changed.
 *   - Mapping icon: partner and order type are locked to the row's values.
 */
import { useEffect, useState } from "react";
import { Checkbox, Modal, Select, message } from "antd";

import { listOfPlPartners } from "../../services/dropdownListsApi";
import {
  listOfOrderTypes,
  getPartnerOrderTypeMapping,
} from "../../services/serviceCategoryApi";
import {
  getClassificationChecklist,
  saveClassificationMapping,
  type ClassificationChecklistItem,
} from "../../services/serviceClassificationMappingApi";

type Option = { label: string; value: number };

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialPartnerId?: number | null;
  initialOrderTypeId?: number | null;
  /** true → partner and order type cannot be changed (opened from the Mapping icon). */
  lockSelection?: boolean;
};

/**
 * ServiceClassificationMappingModal
 * ---------------------------------
 * Popup that lists every classification for a partner and order type as a
 * check/uncheck list, and saves the ticked set.
 *
 * @param open               whether the popup is visible.
 * @param onClose            called when the popup closes without saving.
 * @param onSaved            called after a successful save, so the caller can reload.
 * @param initialPartnerId   partner to preselect when the popup opens.
 * @param initialOrderTypeId order type to preselect when the popup opens.
 * @param lockSelection      true → partner and order type cannot be changed.
 * @returns the modal with its partner and order type selectors and checklist.
 */
const ServiceClassificationMappingModal = ({
  open,
  onClose,
  onSaved,
  initialPartnerId = null,
  initialOrderTypeId = null,
  lockSelection = false,
}: Props) => {
  const [partners, setPartners] = useState<Option[]>([]);
  const [orderTypes, setOrderTypes] = useState<Option[]>([]);

  const [partnerId, setPartnerId] = useState<number | null>(null);
  const [orderTypeId, setOrderTypeId] = useState<number | null>(null);

  const [partnerOrderMappingId, setPartnerOrderMappingId] = useState<number | null>(null);
  const [items, setItems] = useState<ClassificationChecklistItem[]>([]);
  const [checkedIds, setCheckedIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  /**
   * clearChecklist
   * --------------
   * Removes the loaded mapping and checklist, so no stale items stay on screen.
   */
  const clearChecklist = () => {
    setPartnerOrderMappingId(null);
    setItems([]);
    setCheckedIds([]);
  };

  /**
   * loadOrderTypes
   * --------------
   * Fills the Order Type dropdown with the order types for one partner.
   *
   * @param partner database id of the chosen partner.
   */
  const loadOrderTypes = async (partner: number) => {
    try {
      const res = await listOfOrderTypes(partner);
      const data = res?.data?.data || res?.data || [];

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

  /**
   * loadChecklist
   * -------------
   * Finds the partner-order mapping for a partner and order type, then loads
   * its classifications and ticks the ones already enabled.
   *
   * @param partner   database id of the chosen partner.
   * @param orderType database id of the chosen order type.
   */
  const loadChecklist = async (partner: number, orderType: number) => {
    try {
      setLoading(true);
      clearChecklist();

      const mappingRes = await getPartnerOrderTypeMapping(partner, orderType);
      const mapping = mappingRes?.data?.data || mappingRes?.data;

      if (!mapping?.id) {
        message.warning("No partner-order mapping exists for this partner and order type");
        return;
      }

      setPartnerOrderMappingId(mapping.id);

      const checklistRes = await getClassificationChecklist(mapping.id);
      const list: ClassificationChecklistItem[] =
        checklistRes?.data?.data || checklistRes?.data || [];

      setItems(list);
      setCheckedIds(list.filter((item) => item.enabled).map((item) => item.serviceClassificationId));
    } catch {
      message.error("Failed to load service classifications");
    } finally {
      setLoading(false);
    }
  };

  /* Reset and prefill each time the modal opens. */
  useEffect(() => {
    if (!open) return;

    setPartnerId(initialPartnerId);
    setOrderTypeId(initialOrderTypeId);
    setOrderTypes([]);
    clearChecklist();

    /**
     * loadPartners
     * ------------
     * Fills the 3PL Partner dropdown. Shows an error message if the list
     * cannot be loaded.
     */
    const loadPartners = async () => {
      try {
        const res = await listOfPlPartners();
        const data = res?.data?.data || res?.data || [];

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

    loadPartners();

    if (initialPartnerId) {
      loadOrderTypes(initialPartnerId);
    }

    if (initialPartnerId && initialOrderTypeId) {
      loadChecklist(initialPartnerId, initialOrderTypeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /**
   * handlePartnerChange
   * -------------------
   * Clears the order type and checklist, then loads the order types for the
   * newly chosen partner.
   *
   * @param value database id of the chosen partner.
   */
  const handlePartnerChange = (value: number) => {
    setPartnerId(value);
    setOrderTypeId(null);
    setOrderTypes([]);
    clearChecklist();
    loadOrderTypes(value);
  };

  /**
   * handleOrderTypeChange
   * ---------------------
   * Records the chosen order type and loads the checklist when a partner is
   * already selected.
   *
   * @param value database id of the chosen order type.
   */
  const handleOrderTypeChange = (value: number) => {
    setOrderTypeId(value);
    if (partnerId) {
      loadChecklist(partnerId, value);
    }
  };

  /**
   * handleSave
   * ----------
   * Saves the whole checked set for the loaded mapping. Closes the popup and
   * calls onSaved on success; shows the backend message on failure.
   */
  const handleSave = async () => {
    if (!partnerOrderMappingId) return;

    try {
      setSaving(true);

      const res = await saveClassificationMapping(partnerOrderMappingId, checkedIds);

      if (res?.status === "OK") {
        message.success(res?.message || "Service classification mapping saved");
        onSaved();
        onClose();
      } else {
        message.error(res?.message || "Failed to save service classification mapping");
      }
    } catch (error: any) {
      message.error(
        error?.response?.data?.message ||
          error?.message ||
          "Failed to save service classification mapping",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={lockSelection ? "🔀 Classification Mapping" : "➕ Service Classification Mapping"}
      onCancel={onClose}
      onOk={handleSave}
      okText="Save"
      okButtonProps={{ disabled: !partnerOrderMappingId || loading }}
      confirmLoading={saving}
      width={560}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="mb-1 text-sm font-medium">3PL Partner</div>
            <Select
              className="w-full"
              placeholder="Select 3PL Partner"
              options={partners}
              value={partnerId ?? undefined}
              onChange={handlePartnerChange}
              disabled={lockSelection}
              showSearch
              optionFilterProp="label"
            />
          </div>

          <div className="flex-1 min-w-[200px]">
            <div className="mb-1 text-sm font-medium">Order Type</div>
            <Select
              className="w-full"
              placeholder="Select Order Type"
              options={orderTypes}
              value={orderTypeId ?? undefined}
              onChange={handleOrderTypeChange}
              disabled={lockSelection || !partnerId}
              showSearch
              optionFilterProp="label"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-sm text-gray-500">Loading...</div>
        ) : partnerOrderMappingId && items.length === 0 ? (
          <div className="text-sm text-gray-500">No classifications found</div>
        ) : partnerOrderMappingId ? (
          <Checkbox.Group
            className="flex flex-col gap-2"
            value={checkedIds}
            onChange={(values) => setCheckedIds(values as number[])}
            options={items.map((item) => ({
              label: item.classificationActive
                ? item.classificationName
                : `${item.classificationName} (inactive)`,
              value: item.serviceClassificationId,
              // An inactive classification can't be newly enabled; one already enabled stays adjustable.
              disabled: !item.classificationActive && !item.enabled,
            }))}
          />
        ) : null}
      </div>
    </Modal>
  );
};

export default ServiceClassificationMappingModal;
