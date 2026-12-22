/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  DynamicForm.tsx file - reusable popup form that is built from a field configuration
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * DynamicForm.tsx — Config-driven modal form (DynamicFormModal).
 *
 * Renders an antd Modal whose fields are described by a Field[] config
 * (text/number/textarea/select/checkbox/radio/hidden), with 1- or 2-column
 * layout, required-field validation, conditional show/hide, and per-field
 * onChange hooks. Manages internal formData/errors and emits values via onSubmit.
 */
import { Modal, Input, Select, Checkbox, Radio, Button } from "antd";
import { useState, useEffect } from "react";

/** Describes one input on the form. The data modules build lists of these. */
export type Field = {
  name: string; // key this value is stored under
  label: string; // text shown above the input
  type: string; // text, number, textarea, select, checkbox, radio, hidden
  required?: boolean; // must be filled in before the form can be saved
  options?: { label: string; value: any }[]; // choices for select / radio
  max?: number; // longest text allowed
  min?: number; // smallest number allowed
  onChange?: (value: any, formData: any) => void; // for cascading dropdowns
  disabled?: boolean; // greyed out (e.g. until its parent is chosen)
  hidden?: boolean; // kept in the data but not shown
  fullWidth?: boolean; // spans both columns in the 2-column layout
  /** For type "select" — renders antd's multi-select mode. */
  multiple?: boolean;
};

/** Props of the form popup. */
type Props = {
  open: boolean; // whether the popup is on screen
  onClose: () => void; // called when the user cancels
  fields: Field[]; // the inputs to draw, from a data module
  onSubmit: (values: any) => void; // called with the values once they are valid
  title?: string; // heading of the popup
  initialValues?: any; // existing values, when editing
  /** 1 = single column (default), 2 = side-by-side grid */
  columns?: 1 | 2;
};

/**
 * DynamicFormModal
 * ----------------
 * A popup form built from a list of field descriptions instead of hand-written
 * markup. Every Add/Edit screen in the app reuses it, which is why they all
 * look and behave the same.
 *
 * It holds the values while the user types and checks the required fields, but
 * it never talks to the server itself: on save it simply hands the finished
 * values back to the page through onSubmit.
 *
 * @param props see the Props type above.
 * @returns the form popup.
 */
const DynamicFormModal = ({
  open,
  onClose,
  fields,
  onSubmit,
  title,
  initialValues,
  columns = 1,
}: Props) => {
  // Everything the user has typed so far. New records start out active.
  const [formData, setFormData] = useState<any>({ active: true });

  // Validation messages, keyed by field name; empty means the field is fine.
  const [errors, setErrors] = useState<Record<string, string>>({});

  /**
   * handleChange
   * ------------
   * ✅ HANDLE CHANGE — records a new value, clears that field's error, and
   * runs the field's own onChange so cascading dropdowns can reload.
   *
   * @param name  which field changed.
   * @param value its new value.
   * @param field the field description, when it has an onChange hook.
   * @returns nothing.
   */
  const handleChange = (name: string, value: any, field?: Field) => {
    const updatedForm = { ...formData, [name]: value };

    setFormData(updatedForm);

    // Typing in a field means its previous complaint no longer applies.
    setErrors((prev) => ({ ...prev, [name]: "" }));

    // Pass the change up so the page can, for example, reload a child list.
    if (field?.onChange) {
      field.onChange(value, updatedForm);
    }
  };

  /* ✅ ON OPEN: reset state — edit mode uses initialValues, add mode defaults active=true */
  useEffect(() => {
    // Closing: just clear any leftover complaints.
    if (!open) {
      setErrors({});
      return;
    }

    // Edit mode starts from the existing record; add mode starts blank.
    if (initialValues) {
      setFormData({ active: true, ...initialValues });
    } else {
      setFormData({ active: true });
    }

    setErrors({});
  }, [open, initialValues]);

  /**
   * renderField
   * -----------
   * ✅ RENDER FIELD — turns one field description into the matching input.
   *
   * @param field the field to draw.
   * @returns the input element for that field's type.
   */
  const renderField = (field: Field) => {
    switch (field.type) {
      case "text":
      case "number":
        return (
          <Input
            type={field.type}
            value={formData[field.name] || ""}
            placeholder={field.label}
            maxLength={field.max} // ✅ HARD LIMIT (prevents typing beyond max)
            status={errors[field.name] ? "error" : ""}
            disabled={field.disabled}
            onChange={(e) => {
              let value = e.target.value;

              // ✅ Optional manual safety (for number fields etc.)
              if (field.max && value.length > field.max) {
                value = value.slice(0, field.max);
              }

              handleChange(field.name, value);
            }}
          />
        );

      case "textarea":
        return (
          <Input.TextArea
            value={formData[field.name] || ""}
            placeholder={field.label}
            maxLength={field.max} // ✅ restrict here also
            status={errors[field.name] ? "error" : ""}
            onChange={(e) => handleChange(field.name, e.target.value)}
          />
        );

      /* ✅ FIXED SELECT */
     case "select":
  return (
    <Select
      className="w-full"
      mode={field.multiple ? "multiple" : undefined}
      value={formData[field.name] ?? (field.multiple ? [] : undefined)}
      options={field.options}
      placeholder={`Select ${field.label}`}
      status={errors[field.name] ? "error" : ""}
      disabled={field.disabled}
      onChange={(val) => handleChange(field.name, val, field)}
      allowClear
    />
  );

      case "checkbox":
        return (
          <Checkbox
            checked={
              formData[field.name] ?? (field.name === "active" ? true : false)
            }
            onChange={(e) => handleChange(field.name, e.target.checked)}
          />
        );

      case "radio":
        return (
          <Radio.Group
            value={formData[field.name]}
            options={field.options}
            onChange={(e) => handleChange(field.name, e.target.value)}
          />
        );

      case "hidden":
        return null;

      default:
        return null;
    }
  };

  /**
   * handleSubmit
   * ------------
   * ✅ SUBMIT — tidies the values, checks the required fields, and only then
   * hands the result to the page. Saving itself is the page's job.
   *
   * @returns nothing; stops early and shows messages when a field is missing.
   */
  const handleSubmit = () => {
    // Trim every string value so leading/trailing spaces are never submitted
    // (and a whitespace-only entry counts as empty for required validation).
    const trimmed: Record<string, any> = { ...formData };
    Object.keys(trimmed).forEach((key) => {
      if (typeof trimmed[key] === "string") {
        trimmed[key] = trimmed[key].trim();
      }
    });

    // Collect a message for every required field the user left blank.
    const newErrors: Record<string, string> = {};

    fields.forEach((field) => {
      if (field.required) {
        const value = trimmed[field.name];

        if (value === undefined || value === null || value === "") {
          newErrors[field.name] = `${field.label} is required`;
        }
      }
    });

    setErrors(newErrors);

    // Something is missing - keep the popup open and show the messages.
    if (Object.keys(newErrors).length > 0) return;

    // Reflect the trimmed values in the inputs, then submit them.
    setFormData(trimmed);
    onSubmit(trimmed);
  };

/**
 * handleModalClose
 * ----------------
 * Clears the form before closing, so the next time it opens in add mode it
 * starts blank rather than showing the last record's values.
 *
 * @returns nothing.
 */
  const handleModalClose = () => {
  setFormData({ active: true }); // reset form
  setErrors({}); // clear validation errors
  onClose();
};

  // Two-column layout is used by the wider forms, such as the module registry.
  const isTwoCol = columns === 2;

  // The heading tells us whether this is an add or an edit, which changes the
  // wording on the save button.
  const isEdit = title?.toLowerCase().includes("edit");

 return (
  <Modal
    open={open}
    onCancel={handleModalClose}
    mask={{ closable: false }}
    footer={null}
    width={isTwoCol ? 760 : 600}
    centered
    destroyOnHidden
    className="oa-dynamic-form-modal"
  >
    {/* Flat white header (matches HTML reference) */}
    <div className="oa-form-header">
      <div className="oa-form-header-title">{title || "Dynamic Form"}</div>
    </div>

    {/* BODY */}
    <div className="oa-form-body">
      <div
        className={
          isTwoCol
            ? "grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4"
            : "flex flex-col gap-4"
        }
      >
        {fields.map((field) => {
            
         // Hide Direction only when Use as Filter is checked
          if (
            field.name === "direction" &&
            Boolean(formData?.useAsFilter)
          ) {
            return null;
          }

          if (field.hidden) return null;

          /* Checkboxes render inline: control + label on the same line. */
          if (field.type === "checkbox") {
            return (
              <div
                key={field.name}
                className={
                  isTwoCol && field.fullWidth ? "sm:col-span-2" : undefined
                }
              >
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  {renderField(field)}
                  <span className="oa-form-label" style={{ marginBottom: 0 }}>
                    {field.label}
                    {field.required && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </span>
                </label>
                {errors[field.name] && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors[field.name]}
                  </p>
                )}
              </div>
            );
          }

          return (
            <div
              key={field.name}
              className={
                isTwoCol && field.fullWidth ? "sm:col-span-2" : undefined
              }
            >
              <label className="oa-form-label">
                {field.label}
                {field.required && (
                  <span className="text-red-500 ml-1">*</span>
                )}
              </label>
              {renderField(field)}
              {errors[field.name] && (
                <p className="text-red-500 text-xs mt-1">
                  {errors[field.name]}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>

    {/* FOOTER */}
    <div className="oa-form-footer">
      <Button onClick={handleModalClose}>Cancel</Button>
      <Button
        type="primary"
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

export default DynamicFormModal;
