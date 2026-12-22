/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  WarrantyEntitlementForm.tsx file - add / edit popup for warranty entitlements
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * WarrantyEntitlementForm.tsx — Add / Edit Warranty Entitlement modal.
 *
 * Mirrors the Service Category modal. Loads partner + warranty-type dropdowns
 * from /restwarranty/list. In ADD mode the user picks one partner and several
 * warranty types (POST /restwarranty/addnew with warrantyList[]); in EDIT mode
 * a single entitlement is updated (POST /restwarranty/save). Styled with the
 * shared oa-form-* classes used by DynamicForm.
 */
import { useEffect, useState } from "react";
import { Modal, Select, Checkbox, Button, message } from "antd";
import {
  listWarrantyDropdowns,
  getWarrantyEntitlementById,
  saveWarrantyEntitlement,
  addWarrantyEntitlement,
} from "../../services/warrantyEntitlementApi";

type Props = {
  open: boolean;
  editId: number | null;
  onClose: () => void;
  onSuccess: () => void;
};

const WarrantyEntitlementModal = ({
  open,
  editId,
  onClose,
  onSuccess,
}: Props) => {
  const [partners, setPartners] = useState<
    { label: string; value: number }[]
  >([]);
  const [warrantyTypes, setWarrantyTypes] = useState<
    { label: string; value: string }[]
  >([]);

  const [partnerId, setPartnerId] = useState<number | undefined>();
  const [warrantyList, setWarrantyList] = useState<string[]>([]); // add mode
  const [warrantyType, setWarrantyType] = useState<string | undefined>(); // edit mode
  const [active, setActive] = useState(true);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const isEdit = editId !== null;

  /* Load partner + warranty-type dropdowns when the modal opens. */
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const res = await listWarrantyDropdowns();
        const data = res?.data ?? {};
        const pl: any[] = data.PartnerList ?? [];
        const wl: string[] = data.WarrantyEntitlementList ?? [];
        setPartners(pl.map((p) => ({ label: p.name, value: p.id })));
        setWarrantyTypes(wl.filter(Boolean).map((w) => ({ label: w, value: w })));
      } catch {
        message.error("Failed to load form options");
      }
    })();
  }, [open]);

  /* Reset on close; prefill on edit. */
  useEffect(() => {
    if (!open) {
      setPartnerId(undefined);
      setWarrantyList([]);
      setWarrantyType(undefined);
      setActive(true);
      setErrors({});
      return;
    }

    if (editId !== null) {
      (async () => {
        try {
          const res = await getWarrantyEntitlementById(editId);
          const e = res?.data?.entitlement ?? res?.data;
          setPartnerId(e?.partner?.id);
          setWarrantyType(e?.warrantyEntitlementType);
          setActive(e?.active ?? true);
        } catch {
          message.error("Failed to load warranty entitlement");
        }
      })();
    }
  }, [open, editId]);

  const handleSubmit = async () => {
  const newErrors: Record<string, string> = {};

  if (!partnerId) {
    newErrors.partner = "3PL Partner is required";
  }

  if (isEdit) {
    if (!warrantyType) {
      newErrors.warranty = "Warranty Entitlement is required";
    }
  } else if (warrantyList.length === 0) {
    newErrors.warranty = "Select at least one Warranty Entitlement";
  }

  setErrors(newErrors);

  if (Object.keys(newErrors).length > 0) return;

  try {
    setSubmitting(true);

    const res: any = isEdit
      ? await saveWarrantyEntitlement({
          id: editId,
          partner: { id: partnerId },
          warrantyEntitlementType: warrantyType,
          active,
        })
      : await addWarrantyEntitlement({
          partner: { id: partnerId },
          warrantyList,
          active,
        });

    if (res?.status === "OK") {
      message.success(res?.message || "Saved");

      onClose();
      onSuccess();
    } else {
      message.error(res?.message || "Failed to save warranty entitlement");
    }
  } catch (error: any) {
    message.error(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to save warranty entitlement"
    );
  } finally {
    setSubmitting(false);
  }
};

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={600}
      centered
      destroyOnHidden
      className="oa-dynamic-form-modal"
    >
      <div className="oa-form-header">
        <div className="oa-form-header-title">
          {isEdit
            ? "✏️ Edit Warranty Entitlement"
            : "➕ Add Warranty Entitlement"}
        </div>
      </div>

      <div className="oa-form-body">
        <div className="flex flex-col gap-4">
          {/* Partner */}
          <div>
            <label className="oa-form-label">
              3PL Partner<span className="text-red-500 ml-1">*</span>
            </label>
            <Select
              className="w-full"
              value={partnerId}
              options={partners}
              placeholder="Select 3PL Partner"
              showSearch
              optionFilterProp="label"
              status={errors.partner ? "error" : ""}
              onChange={(v) => {
                setPartnerId(v);
                setErrors((p) => ({ ...p, partner: "" }));
              }}
            />
            {errors.partner && (
              <p className="text-red-500 text-xs mt-1">{errors.partner}</p>
            )}
          </div>

          {/* Warranty entitlement(s) */}
          <div>
            <label className="oa-form-label">
              Warranty Entitlement<span className="text-red-500 ml-1">*</span>
            </label>
            {isEdit ? (
              <Select
                className="w-full"
                value={warrantyType}
                options={warrantyTypes}
                placeholder="Select Warranty Entitlement"
                showSearch
                optionFilterProp="label"
                status={errors.warranty ? "error" : ""}
                onChange={(v) => {
                  setWarrantyType(v);
                  setErrors((p) => ({ ...p, warranty: "" }));
                }}
              />
            ) : (
              <Select
                mode="multiple"
                className="w-full"
                value={warrantyList}
                options={warrantyTypes}
                placeholder="Select one or more Warranty Entitlements"
                optionFilterProp="label"
                status={errors.warranty ? "error" : ""}
                onChange={(v) => {
                  setWarrantyList(v);
                  setErrors((p) => ({ ...p, warranty: "" }));
                }}
              />
            )}
            {errors.warranty && (
              <p className="text-red-500 text-xs mt-1">{errors.warranty}</p>
            )}
          </div>

          {/* Active */}
          <div>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <Checkbox
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              <span className="oa-form-label" style={{ marginBottom: 0 }}>
                Active
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="oa-form-footer">
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          type="primary"
          loading={submitting}
          onClick={handleSubmit}
          style={{
            background: "var(--accent)",
            borderColor: "var(--accent)",
            color: "#fff",
            fontWeight: 600,
          }}
        >
          {isEdit ? "Save Changes" : "Save"}
        </Button>
      </div>
    </Modal>
  );
};

export default WarrantyEntitlementModal;
