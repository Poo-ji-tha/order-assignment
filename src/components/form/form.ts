/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  form.ts file - shared field description used by the dynamic form
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * form.ts — Shared Field type for the dynamic form system.
 *
 * Declares the Field config shape (name, label, type, validation, options, and
 * conditional onChange/disabled/hidden/showWhen hooks) consumed by DynamicForm
 * and the per-entity form config builders. Types only; no runtime code.
 */
export type Field = {
  name: string;
  label: string;
  type: string;
  required?: boolean;
  options?: { label: string; value: any }[];
  max?: number;
  min?: number;
  onChange?: (value: any, formData: any) => void;
  disabled?: boolean;
  hidden?: boolean;
  /** In 2-column mode, set true to make this field span the full row. */
  fullWidth?: boolean;
  showWhen?: (values: any) => boolean;
   multiple?: boolean;   
};
