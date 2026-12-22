/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  AssignmentTrace.tsx file - step-by-step view of how the engine picked a hub for an order
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * AssignmentTrace.tsx — Assignment pipeline trace visualizer.
 *
 * Renders the trace response (from /assignment/trigger or
 * /assignmentlog/trace/{orderId}) as a step-by-step timeline, with the full
 * order/hub/profile detail behind a "Show all details" toggle. Exports the
 * TriggerData types and unwrapTriggerData helper; shared by the Manual Trigger
 * and Assignment Trace pages. Plain React (useMemo/useState), no UI library.
 */
import { useMemo, useState } from "react";

/* ---- types loosely mirroring the trace response ---- */
type RawScores = Record<string, number>;

export type HubCandidate = {
  hubId: number;
  hubName: string;
  partnerId: number;
  partnerName: string;
  rawScores: RawScores;
  finalScore: number | null;
  isWinner: boolean;
};

export type ProfileCandidate = {
  profileId: number;
  profileName: string;
  matchLevel: number | null;
  matchLevelName: string | null;
  isDefault: boolean;
  selected: boolean;
};

export type TraceStep = {
  stepNumber: number;
  stepName: string;
  stepStatus: string;
  stepDetail: string;
  createdAt: string;
};

export type TraceError =
  | { errorStatus?: string; errorMessage?: string }
  | string
  | null;

export type TriggerData = {
  source?: string;
  orderId?: string;
  orderNumber?: string;
  orderType?: string;
  serviceType?: string;
  serviceCategory?: string | null;
  productType?: string;
  orderWarranty?: string;
  sfdcOrderLink?: string;
  triggeredBy?: string | null;
  triggeredAt?: string;
  status?: string;
  customerPostalCode?: {
    id: number;
    countryId: number;
    stateId: number;
    cityId: number;
    zipCode: string;
    latitude: number;
    longitude: number;
  };
  profileSelection?: {
    winnerProfileId: number | null;
    winnerProfileName: string | null;
    winnerProfileVersion: number | null;
    winnerMatchLevel: number | null;
    winnerMatchLevelName: string | null;
    candidates: ProfileCandidate[];
  };
  hubCandidates?: HubCandidate[];
  winner?: {
    hubId: number;
    hubName: string;
    partnerId: number;
    partnerName: string;
    finalScore: number | null;
  };
  traceSteps?: TraceStep[];
  error?: TraceError;
};

/**
 * Locate the payload that actually holds the pipeline result, regardless of how
 * the backend wraps it (raw body, `{status,message,data}` envelope, or a
 * double-nested `data.data`) — picking whichever level exposes `traceSteps`.
 */
export const unwrapTriggerData = (res: any): TriggerData => {
  const candidates = [res, res?.data, res?.data?.data].filter(
    (c) => c && typeof c === "object",
  );
  return (
    candidates.find((c) => Array.isArray(c.traceSteps)) ??
    candidates[candidates.length - 1] ??
    {}
  );
};

const fmtScore = (v: number | null | undefined) =>
  v == null ? "—" : v.toFixed(2);

const STEP_LABELS: Record<string, string> = {
  SFDC_FETCH: "Salesforce Fetch",
  POSTAL_CODE_LOOKUP: "Postal Code Lookup",
  ORDER_TYPE_RESOLVED: "Order Type Resolved",
  PROFILE_SELECTION: "Profile Selection",
  PARAMETERS_LOADED: "Parameters Loaded",
  CANDIDATE_GENERATION: "Candidate Generation",
  MODULE_CALL_DISTANCE: "Module Call — Distance",
  SCORING: "Scoring",
  WINNER_SELECTION: "Winner Selection",
  SFDC_UPDATE: "Salesforce Update",
};

const prettyStep = (name: string) =>
  STEP_LABELS[name] ||
  name
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

/* ============================================================= */
/* Main component                                                 */
/* ============================================================= */
const AssignmentTrace = ({ result }: { result: TriggerData }) => {
  const [showDetails, setShowDetails] = useState(false);
  const steps = result.traceSteps ?? [];
  const errMsg = errorText(result.error);
  const hasError = Boolean(errMsg);

  const baseTime = steps[0] ? new Date(steps[0].createdAt).getTime() : 0;

  return (
    <div>
      {hasError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="font-semibold">⚠️ Pipeline error</div>
          <div className="mt-0.5 break-words text-xs">{errMsg}</div>
        </div>
      )}

      {/* Step timeline — the primary view */}
      {steps.length > 0 ? (
        <div className="space-y-3">
          {steps.map((step, i) => (
            <StepCard
              key={`${step.stepNumber}-${i}`}
              index={i}
              step={step}
              result={result}
              isFinal={i === steps.length - 1 && !hasError}
              offsetMs={
                baseTime
                  ? new Date(step.createdAt).getTime() - baseTime
                  : null
              }
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="mb-2 text-sm text-gray-500">
            No trace steps were returned. Raw response:
          </p>
          <pre className="max-h-96 overflow-auto rounded bg-gray-50 p-3 text-xs text-gray-700">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}

      {/* Full details — collapsed by default */}
      <div className="mt-5">
        <button
          onClick={() => setShowDetails((s) => !s)}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          {showDetails ? "▲ Hide full details" : "▾ Show all details"}
        </button>
      </div>

      {showDetails && (
        <div className="mt-4 space-y-4">
          <OrderSummary result={result} />
          {result.winner && (
            <div className="rounded-xl border-2 border-green-400 bg-green-50/60 p-4">
              <div className="mb-1 flex items-center gap-2">
                <span className="text-lg">🏆</span>
                <span className="text-sm font-semibold text-green-800">
                  Assignment Winner
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
                <span className="text-base font-semibold text-gray-900">
                  {result.winner.hubName}
                </span>
                <Meta k="Partner" v={result.winner.partnerName} />
                <Meta k="Hub ID" v={result.winner.hubId} />
                <Meta k="Final Score" v={fmtScore(result.winner.finalScore)} />
              </div>
            </div>
          )}
          {result.hubCandidates && result.hubCandidates.length > 0 && (
            <HubCandidatesTable candidates={result.hubCandidates} />
          )}
          {result.profileSelection &&
            result.profileSelection.candidates.length > 0 && (
              <ProfileSelectionCard selection={result.profileSelection} />
            )}
        </div>
      )}
    </div>
  );
};

/* normalize the error field (object | string | null) to a display string */
const errorText = (err: TraceError | undefined): string => {
  if (!err) return "";
  if (typeof err === "string") return err;
  return err.errorMessage || err.errorStatus || "";
};

const Meta = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <span className="text-gray-600">
    {k}: <b className="font-medium text-gray-900">{v}</b>
  </span>
);

/* ============================================================= */
/* Order summary                                                  */
/* ============================================================= */
const OrderSummary = ({ result }: { result: TriggerData }) => {
  const rows: [string, React.ReactNode][] = [
    ["Source", result.source],
    ["Order ID", result.orderId],
    ["Order Number", result.orderNumber],
    ["Order Type", result.orderType],
    ["Service Type", result.serviceType],
    ["Service Category", result.serviceCategory ?? "—"],
    ["Product Type", result.productType],
    ["Warranty", result.orderWarranty],
    ["Status", result.status],
    ["Triggered By", result.triggeredBy ?? "—"],
    [
      "Triggered At",
      result.triggeredAt
        ? new Date(result.triggeredAt).toLocaleString()
        : undefined,
    ],
  ];
  const pc = result.customerPostalCode;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold">Order Summary</h3>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-4">
        {rows
          .filter(([, v]) => v !== undefined && v !== null && v !== "")
          .map(([k, v]) => (
            <div key={k} className="min-w-0">
              <div className="text-xs text-gray-500">{k}</div>
              <div
                className="truncate font-medium text-gray-900"
                title={String(v)}
              >
                {v}
              </div>
            </div>
          ))}
      </div>

      {pc && (
        <div className="mt-3 border-t pt-3">
          <div className="mb-2 text-xs font-semibold text-gray-500">
            Customer Postal Code
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <Cell k="Zip" v={pc.zipCode} />
            <Cell k="Postal ID" v={pc.id} />
            <Cell k="Country ID" v={pc.countryId} />
            <Cell k="State ID" v={pc.stateId} />
            <Cell k="Latitude" v={pc.latitude} />
            <Cell k="Longitude" v={pc.longitude} />
          </div>
        </div>
      )}

      {result.sfdcOrderLink && (
        <div className="mt-3 text-sm">
          <span className="text-gray-500">SFDC Order: </span>
          <a
            href={result.sfdcOrderLink}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 hover:underline"
          >
            {result.sfdcOrderLink}
          </a>
        </div>
      )}
    </div>
  );
};

const Cell = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div>
    <div className="text-xs text-gray-500">{k}</div>
    <div className="font-medium text-gray-900">{v}</div>
  </div>
);

/* ============================================================= */
/* Step card                                                      */
/* ============================================================= */
type StepStyle = { dot: string; pillBg: string; pillText: string };

const stepStyle = (status: string, win: boolean): StepStyle => {
  const s = status.toUpperCase();
  if (s === "ERROR" || s === "FAILED")
    return { dot: "#ef4444", pillBg: "bg-red-100", pillText: "text-red-700" };
  if (s === "SKIPPED")
    return {
      dot: "#f59e0b",
      pillBg: "bg-amber-100",
      pillText: "text-amber-700",
    };
  // SUCCESS (or unknown) — green when it's the final winning step
  return {
    dot: win ? "#16a34a" : "#3b82f6",
    pillBg: "bg-green-100",
    pillText: "text-green-700",
  };
};

const StepCard = ({
  step,
  index,
  result,
  isFinal,
  offsetMs,
}: {
  step: TraceStep;
  index: number;
  result: TriggerData;
  isFinal: boolean;
  offsetMs: number | null;
}) => {
  const [open, setOpen] = useState(false);
  const ok = step.stepStatus.toUpperCase() === "SUCCESS";
  const win = isFinal && ok;
  const style = stepStyle(step.stepStatus, win);

  return (
    <div
      className={`rounded-xl border bg-white transition ${
        win ? "border-2 border-green-400 bg-green-50/40" : "border-gray-200"
      }`}
    >
      <div className="flex items-start gap-3 p-4">
        <span
          className="flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-semibold"
          style={{ backgroundColor: style.dot, color: "#ffffff" }}
        >
          {win ? "✓" : index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-semibold ${
                win ? "text-green-700" : "text-gray-900"
              }`}
            >
              {prettyStep(step.stepName)}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${style.pillBg} ${style.pillText}`}
            >
              {step.stepStatus}
            </span>
          </div>
          <div className="mt-1 text-xs text-gray-600">
            {summarizeStep(step, result)}
          </div>
          {step.stepDetail && (
            <button
              onClick={() => setOpen((o) => !o)}
              className="mt-1.5 text-xs font-medium text-blue-600 hover:underline"
            >
              {open ? "▲ Hide details" : "▾ View more"}
            </button>
          )}
        </div>
        {offsetMs != null && (
          <span className="flex-none text-xs text-gray-400">{offsetMs}ms</span>
        )}
      </div>

      {open && step.stepDetail && <StepDetail detail={step.stepDetail} />}
    </div>
  );
};

/* human-friendly one-liner shown collapsed, enriched from result context */
const summarizeStep = (
  step: TraceStep,
  result: TriggerData,
): React.ReactNode => {
  switch (step.stepName) {
    case "POSTAL_CODE_LOOKUP": {
      const pc = result.customerPostalCode;
      return pc
        ? `Zip ${pc.zipCode} · lat ${pc.latitude}, lon ${pc.longitude}`
        : step.stepDetail;
    }
    case "PROFILE_SELECTION": {
      const ps = result.profileSelection;
      return ps?.winnerProfileName ? (
        <>
          Using: <b className="text-gray-800">{ps.winnerProfileName}</b>
          {ps.winnerMatchLevelName ? ` · ${ps.winnerMatchLevelName}` : ""}
        </>
      ) : (
        step.stepDetail
      );
    }
    case "CANDIDATE_GENERATION": {
      const n = result.hubCandidates?.length;
      return n ? `${n} hub candidates evaluated` : step.stepDetail;
    }
    case "MODULE_CALL_DISTANCE": {
      const n = tryParseJsonArray(step.stepDetail)?.length;
      return `Distance computed for ${n ?? "?"} hubs`;
    }
    case "SCORING": {
      const n = tryParseJsonArray(step.stepDetail)?.length;
      return `${n ?? "?"} hubs scored`;
    }
    case "WINNER_SELECTION":
      return result.winner ? (
        <>
          <b className="text-gray-800">{result.winner.hubName}</b> ·{" "}
          {result.winner.partnerName} · Score{" "}
          <b className="text-gray-800">{fmtScore(result.winner.finalScore)}</b>
        </>
      ) : (
        step.stepDetail
      );
    default: {
      const d = step.stepDetail || "";
      return d.length > 140 ? d.slice(0, 140) + "…" : d;
    }
  }
};

/* The "View more" detail of a step, always rendered as a table.
 *
 * A step's `stepDetail` comes in a few shapes; we normalize them all to a
 * table so every step reads consistently:
 *   - JSON array of objects  → multi-column table (one row per item)
 *   - JSON object            → two-column Field / Value table
 *   - "key=value" tokens     → two-column Field / Value table
 *   - plain text             → single "Detail" row
 */
type DetailTable =
  | { kind: "rows"; columns: string[]; rows: Record<string, any>[] }
  | { kind: "kv"; pairs: [string, string][] };

const kvValue = (v: unknown): string => {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return formatVal(v);
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

const buildDetailTable = (detail: string): DetailTable => {
  const text = (detail ?? "").trim();

  // 1) JSON array of objects → multi-column table.
  const arr = tryParseJsonArray(text);
  if (arr && arr.length > 0) {
    const columns = Array.from(
      arr.reduce((set: Set<string>, row) => {
        Object.keys(row).forEach((k) => set.add(k));
        return set;
      }, new Set<string>()),
    );
    return { kind: "rows", columns, rows: arr };
  }

  // 2) JSON object → key/value table.
  if (text.startsWith("{")) {
    try {
      const obj = JSON.parse(text);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        return {
          kind: "kv",
          pairs: Object.entries(obj).map(([k, v]) => [k, kvValue(v)]),
        };
      }
    } catch {
      /* not valid JSON — fall through */
    }
  }

  // 3) "key=value" tokens (e.g. `internal=[] external=[DISTANCE(w=100.0)]`,
  //    `zip=06338 postalCodeId=2027`). Bracketed/quoted values stay intact.
  const kvMatches = [
  ...text.matchAll(
    /([A-Za-z_][\w.]*)=(.*?)(?=\s+[A-Za-z_][\w.]*=|$)/g,
  ),
];

if (kvMatches.length > 0) {
  return {
    kind: "kv",
    pairs: kvMatches.map((m) => [m[1], m[2].trim()]),
  };
}

  // 4) Plain text → single Detail row.
  return { kind: "kv", pairs: [["Detail", text || "—"]] };
};

const StepDetail = ({ detail }: { detail: string }) => {
  const table = useMemo(() => buildDetailTable(detail), [detail]);

  if (table.kind === "rows") {
    return (
      <div className="max-h-72 overflow-auto border-t bg-gray-50 px-4 py-3">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-gray-500">
              {table.columns.map((c) => (
                <th key={c} className="px-2 py-1 font-semibold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, i) => (
              <tr key={i} className="border-t border-gray-200">
                {table.columns.map((c) => (
                  <td key={c} className="px-2 py-1 text-gray-800">
                    {formatVal(row[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="max-h-72 overflow-auto border-t bg-gray-50 px-4 py-3">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="px-2 py-1 font-semibold">Field</th>
            <th className="px-2 py-1 font-semibold">Value</th>
          </tr>
        </thead>
        <tbody>
          {table.pairs.map(([k, v], i) => (
            <tr key={i} className="border-t border-gray-200 align-top">
              <td className="whitespace-nowrap px-2 py-1 font-medium text-gray-700">
                {k}
              </td>
              <td className="break-words px-2 py-1 text-gray-800">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const formatVal = (v: unknown) =>
  typeof v === "number" ? v.toFixed(3).replace(/\.?0+$/, "") : String(v);

/* parse a string that may be a JSON array of objects */
const tryParseJsonArray = (s: string): Record<string, any>[] | null => {
  const t = s?.trim();
  if (!t || !t.startsWith("[")) return null;
  try {
    const v = JSON.parse(t);
    return Array.isArray(v) && v.every((x) => x && typeof x === "object")
      ? v
      : null;
  } catch {
    return null;
  }
};

/* ============================================================= */
/* Hub candidates                                                 */
/* ============================================================= */
const HubCandidatesTable = ({ candidates }: { candidates: HubCandidate[] }) => {
  const [showAll, setShowAll] = useState(false);
  const sorted = useMemo(
    () =>
      [...candidates].sort(
        (a, b) => (a.finalScore ?? Infinity) - (b.finalScore ?? Infinity),
      ),
    [candidates],
  );
  const rows = showAll ? sorted : sorted.slice(0, 5);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          Hub Candidates{" "}
          <span className="font-normal text-gray-400">
            ({candidates.length})
          </span>
        </h3>
      </div>
      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-500">
              <th className="px-2 py-1 font-semibold">#</th>
              <th className="px-2 py-1 font-semibold">Hub</th>
              <th className="px-2 py-1 font-semibold">Partner</th>
              <th className="px-2 py-1 font-semibold">Distance</th>
              <th className="px-2 py-1 font-semibold">Final Score</th>
              <th className="px-2 py-1 font-semibold"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c, i) => (
              <tr
                key={c.hubId}
                className={`border-t border-gray-100 ${
                  c.isWinner ? "bg-green-50" : ""
                }`}
              >
                <td className="px-2 py-1.5 text-gray-500">{i + 1}</td>
                <td className="px-2 py-1.5 font-medium text-gray-900">
                  {c.hubName}
                </td>
                <td className="px-2 py-1.5 text-gray-600">{c.partnerName}</td>
                <td className="px-2 py-1.5 text-gray-600">
                  {c.rawScores?.DISTANCE != null
                    ? c.rawScores.DISTANCE.toFixed(1)
                    : "—"}
                </td>
                <td className="px-2 py-1.5 text-gray-900">
                  {fmtScore(c.finalScore)}
                </td>
                <td className="px-2 py-1.5">
                  {c.isWinner && (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold text-green-700">
                      🏆 Winner
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sorted.length > 5 && (
        <button
          onClick={() => setShowAll((s) => !s)}
          className="mt-3 text-xs font-medium text-blue-600 hover:underline"
        >
          {showAll ? "▲ Show top 5" : `▾ View all ${sorted.length} candidates`}
        </button>
      )}
    </div>
  );
};

/* ============================================================= */
/* Profile selection                                              */
/* ============================================================= */
const ProfileSelectionCard = ({
  selection,
}: {
  selection: NonNullable<TriggerData["profileSelection"]>;
}) => (
  <div className="rounded-xl border border-gray-200 bg-white p-4">
    <h3 className="mb-1 text-sm font-semibold">Profile Selection</h3>
    <p className="mb-3 text-xs text-gray-500">
      Winner:{" "}
      <b className="text-gray-800">{selection.winnerProfileName ?? "—"}</b>
      {selection.winnerProfileVersion != null
        ? ` (v${selection.winnerProfileVersion}${
            selection.winnerProfileId != null
              ? `, id ${selection.winnerProfileId}`
              : ""
          })`
        : ""}
      {selection.winnerMatchLevelName
        ? ` · ${selection.winnerMatchLevelName}`
        : ""}
    </p>
    <div className="overflow-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-gray-500">
            <th className="px-2 py-1 font-semibold">Profile</th>
            <th className="px-2 py-1 font-semibold">Match Level</th>
            <th className="px-2 py-1 font-semibold">Default</th>
            <th className="px-2 py-1 font-semibold">Selected</th>
          </tr>
        </thead>
        <tbody>
          {selection.candidates.map((c) => (
            <tr
              key={c.profileId}
              className={`border-t border-gray-100 ${
                c.selected ? "bg-green-50" : ""
              }`}
            >
              <td className="px-2 py-1.5 font-medium text-gray-900">
                {c.profileName}
              </td>
              <td className="px-2 py-1.5 text-gray-600">
                {c.matchLevelName ?? "—"}
              </td>
              <td className="px-2 py-1.5 text-gray-600">
                {c.isDefault ? "Yes" : "—"}
              </td>
              <td className="px-2 py-1.5">
                {c.selected ? (
                  <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold text-green-700">
                    Selected
                  </span>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export default AssignmentTrace;
