/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  BatchImportModal.tsx file - popup used to upload many rows from an Excel or CSV file
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * BatchImportModal.tsx — Reusable bulk-import modal (antd Modal).
 *
 * Drives the import workflow: optionally pick a service provider, download an
 * empty template, upload the completed .xlsx/.csv file, and show progress via an
 * optional SSE subscription (fetch-based, Bearer-authenticated). Caller supplies
 * onDownloadTemplate, onUpload, and subscribeProgress. Used by Hub and Coverage.
 */
import { Modal, Select, Button, Progress, message } from "antd";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpTrayIcon,
  ArrowDownTrayIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { triggerBlobDownload } from "../../utils/downloadFile";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Show the service-provider dropdown (Coverage uses this; Hub doesn't) */
  showProvider?: boolean;
  providers?: { label: string; value: string | number }[];
  /** Order Types list — cascades from selected provider */
  orderTypes?: { label: string; value: number }[];
  /** Called when provider changes to load order types */
  onProviderChange?: (providerId: string | number) => Promise<void>;
  /** Called when user clicks Download template button */
  onDownloadTemplate: () => Promise<void> | void;
  /** Called when user clicks Save / Upload — receives file + selected provider + orderType */
  onUpload: (file: File, provider?: string | number, orderType?: number) => Promise<void> | void;
  /** Optional SSE subscriber — receives a callback to push progress msgs and
   *  returns a handle whose close() ends the stream. */
  subscribeProgress?: (
    cb: (msg: any) => void,
  ) => { close: () => void } | undefined;
  onSuccess?: () => void;
};

const FIELD_LABEL =
  "text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5";

const clampPct = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

/**
 * Progress frames arrive as plain strings with the percent appended to the
 * label, e.g. "Updated to database in progress.16.901884560128455" or
 * "File validation started.0". Messages without a trailing number (e.g.
 * "Waiting for batch to start...") carry no percent. We also tolerate a JSON
 * object form ({ message, percent }).
 */
const parseProgress = (
  raw: unknown,
): { label: string; percent: number | null } => {
  if (raw && typeof raw === "object") {
    const o = raw as any;
    const pct = o.percent ?? o.progress;
    return {
      label: o.message ?? o.status ?? "",
      percent: typeof pct === "number" ? clampPct(pct) : null,
    };
  }

  const text = String(raw ?? "").trim();
  const m = text.match(/(\d+(?:\.\d+)?)\s*$/);
  if (!m) return { label: text, percent: null };

  const label = text.slice(0, m.index).replace(/[.\s]+$/, "");
  return { label: label || text, percent: clampPct(parseFloat(m[1])) };
};

const BatchImportModal = ({
  open,
  onClose,
  title,
  showProvider,
  providers = [],
  orderTypes = [],
  onProviderChange,
  onDownloadTemplate,
  onUpload,
  subscribeProgress,
  onSuccess,
}: Props) => {
  const [provider, setProvider] = useState<string | number | undefined>();
  const [orderType, setOrderType] = useState<number | undefined>();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const esRef = useRef<{ close: () => void } | null>(null);

  /* reset on open/close */
  useEffect(() => {
    if (!open) {
      setProvider(undefined);
      setOrderType(undefined);
      setFile(null);
      setUploading(false);
      setProgress(null);
      setStatusMsg("");
      setErrorMsg(null);
      esRef.current?.close();
      esRef.current = null;
    }
  }, [open]);

  const handleProviderChange = async (value: string | number | undefined) => {
    setProvider(value);
    setOrderType(undefined);
    if (value && onProviderChange) {
      try {
        await onProviderChange(value);
      } catch {
        message.error("Failed to load order types");
      }
    }
  };

  const handleDownload = async () => {
    try {
      await onDownloadTemplate();
    } catch {
      message.error("Failed to download template");
    }
  };

  const handleUpload = async () => {
    if (showProvider && !provider) {
      message.error("Please select a 3PL partner");
      return;
    }
    if (showProvider && !orderType) {
      message.error("Please select an order type");
      return;
    }
    if (!file) {
      message.error("Please select a file");
      return;
    }
    if (!file.name.endsWith(".xlsx")) {
      message.error("Only .xlsx files are supported");
      return;
    }
    try {
      setUploading(true);
      setProgress(0);
      setStatusMsg("Preparing upload…");

      if (subscribeProgress) {
        esRef.current =
          subscribeProgress((msg: any) => {
            const { label, percent } = parseProgress(msg);
            if (label) setStatusMsg(label);
            if (percent !== null) setProgress(percent);
          }) || null;
      }

      await onUpload(file, provider, orderType);

      setProgress(100);
      setStatusMsg("Completed");
      message.success("Batch import completed");
      esRef.current?.close();
      onSuccess?.();
      onClose();
    } catch (e: any) {
      const status = e?.response?.status;
      const responseData = e?.response?.data;

      if (status === 422) {
        // 422 error: automatically download the error report file from backend
        const contentDisposition = e.response.headers?.["content-disposition"];
        let filename = "error-report.xlsx";

        // Extract filename from Content-Disposition header if available
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename[^;=\n]*=(["\']?)([^";]+)\1/);
          if (filenameMatch?.[2]) {
            filename = filenameMatch[2];
          }
        }

        triggerBlobDownload(
          responseData,
          filename,
          e.response.headers?.["content-type"]
        );
        setErrorMsg("Failed to import the data. Please check the downloaded file for errors.");
      } else if (status && status !== 200) {
        // For other non-200 status codes, parse response and display the message
        if (responseData instanceof Blob) {
          // Response is a blob, try to parse it as JSON
          responseData.text().then((text) => {
            try {
              const json = JSON.parse(text);
              setErrorMsg(json?.message || `Upload failed with status ${status}`);
            } catch {
              setErrorMsg(`Upload failed with status ${status}`);
            }
          });
        } else if (typeof responseData === "string") {
          setErrorMsg(responseData);
        } else {
          setErrorMsg(responseData?.message || `Upload failed with status ${status}`);
        }
      } else {
        setErrorMsg(e?.message || "Batch import failed");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      {/* Error modal that stays open until user closes it */}
      {errorMsg && (
        <Modal
          open={true}
          onCancel={() => setErrorMsg(null)}
          footer={[
            <Button key="close" onClick={() => setErrorMsg(null)}>
              Close
            </Button>,
          ]}
          width={520}
          centered
          closable={true}
          title={null}
          className="oa-error-modal"
        >
          <div
            style={{
              background: "var(--surface)",
              color: "var(--text)",
              padding: "20px",
            }}
          >
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon
                style={{ width: 24, height: 24, color: "#dc2626", flexShrink: 0 }}
              />
              <div className="flex-1">
                <div className="font-semibold text-red-600 mb-2">Upload Error</div>
                <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                  {errorMsg}
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Full-screen blocking overlay while the import runs — disables the
          background and shows live progress + the latest status message. */}
      {uploading && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-[440px] max-w-[90vw] rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center gap-2">
              <ArrowUpTrayIcon
                style={{ width: 18, height: 18, color: "var(--accent)" }}
              />
              <span className="text-sm font-semibold text-gray-800">
                Batch import in progress
              </span>
            </div>

            <Progress
              percent={progress ?? 0}
              status={progress === 100 ? "success" : "active"}
              strokeColor={{ from: "#2563eb", to: "#1d4ed8" }}
            />

            <div className="mt-2 text-sm font-medium text-gray-700">
              {statusMsg || "Working…"}
            </div>
            <div className="mt-1 text-[11px] text-gray-400">
              Please keep this window open until the import finishes.
            </div>
          </div>
        </div>
      )}

      <Modal
        open={open}
        onCancel={() => {
          if (!uploading) onClose();
        }}
         mask={{ closable:!uploading}}
        closable={!uploading}
        footer={null}
        width={560}
        centered
        destroyOnHidden
        title={null}
      className="oa-batch-modal"
    >
      {/* Header — flat white, matches HTML reference .modal-header */}
      <div
        style={{
          background: "var(--surface)",
          color: "var(--text)",
          padding: "18px 20px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <ArrowUpTrayIcon
          style={{ width: 18, height: 18, color: "var(--text2)", flexShrink: 0 }}
        />
        <div style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.2 }}>
          {title}
        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-5">
        {/* Warning callout */}
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-snug rounded-md px-3 py-2 mb-4">
          <ExclamationTriangleIcon
            style={{ width: 16, height: 16, flexShrink: 0, marginTop: 1 }}
          />
          <div>
            <strong>Reminder:</strong> This action will replace existing data
            with the uploaded file. The operation is irreversible.
          </div>
        </div>

        {/* Steps */}
        <div className="rounded-lg border border-gray-200 bg-[#f8fafc] px-4 py-3 mb-4">
          <ol className="space-y-1.5 text-[13px] text-gray-700">
            <li className="flex items-start gap-2">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold flex-shrink-0">
                1
              </span>
              <span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-indigo-600 font-medium hover:underline"
                  onClick={handleDownload}
                >
                  <ArrowDownTrayIcon style={{ width: 14, height: 14 }} />
                  Download
                </button>{" "}
                the spreadsheet template.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold flex-shrink-0">
                2
              </span>
              <span>Complete the updates in the spreadsheet.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold flex-shrink-0">
                3
              </span>
              <span>Upload the spreadsheet below.</span>
            </li>
          </ol>
        </div>

        {/* Provider */}
        {showProvider && (
          <div className="mb-4">
            <div className={FIELD_LABEL}>
              3PL partner <span className="text-red-500">*</span>
            </div>
            <Select
              className="w-full"
              value={provider}
              onChange={handleProviderChange}
              options={providers}
              placeholder="Select provider"
              allowClear
            />
          </div>
        )}

        {/* Order Type */}
        {showProvider && (
          <div className="mb-4">
            <div className={FIELD_LABEL}>
              Order Type <span className="text-red-500">*</span>
            </div>
            <Select
              className="w-full"
              value={orderType}
              onChange={setOrderType}
              options={orderTypes}
              placeholder="Select order type"
              allowClear
              disabled={!provider}
            />
          </div>
        )}

        {/* File upload */}
        <div className="mb-2">
          <div className={FIELD_LABEL}>Upload File</div>
          <label
            htmlFor="batch-import-file"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md border ${
              file
                ? "border-indigo-300 bg-indigo-50/40"
                : "border-dashed border-gray-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/30"
            } cursor-pointer`}
          >
            <ArrowUpTrayIcon
              style={{
                width: 18,
                height: 18,
                color: file ? "#2563eb" : "#94a3b8",
                flexShrink: 0,
              }}
            />
            <div className="min-w-0 flex-1">
              {file ? (
                <>
                  <div className="text-sm font-medium text-gray-800 truncate">
                    {file.name}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {(file.size / 1024).toFixed(1)} KB · click to change
                  </div>
                </>
              ) : (
                <>
                  <div className="text-sm text-gray-700">
                    Click to select a file
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Supports .xlsx 
                  </div>
                </>
              )}
            </div>
            <input
              id="batch-import-file"
              type="file"
              accept=".xlsx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
        </div>

        {/* Live progress is shown in the full-screen overlay above. */}
      </div>

      {/* Footer */}
      <div
        className="flex justify-end gap-2 px-5 py-3.5"
        style={{ borderTop: "1px solid var(--border)", background: "var(--surface)" }}
      >
        <Button onClick={onClose} disabled={uploading}>
          Cancel
        </Button>
        <Button
          type="primary"
          loading={uploading}
          onClick={handleUpload}
          style={{
            background: "var(--accent)",
            borderColor: "var(--accent)",
            fontWeight: 600,
          }}
        >
          Upload
        </Button>
      </div>
      </Modal>
    </>
  );
};

export default BatchImportModal;
