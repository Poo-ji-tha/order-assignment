/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  coverageData.tsx file - row shape, table columns and form fields for hub coverage
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * coverageData — Hub Coverage table column defs + Add/Edit form config.
 *
 * Defines the Coverage row type (flat shape from /coverage/showdata), the
 * dynamic TanStack column definitions for the coverage grid — including
 * grouped Order Type -> Category priority columns derived from each row's
 * `priorities` object — and the dynamic form config for the Add/Edit
 * Coverage modal (partner → hub → postal code → priorities → active).
 */
import type { ColumnDef } from "@tanstack/react-table";
import type { Field } from "../components/form/form";

/* ================= TYPES =================
 * Matches the flat shape returned by /coverage/showdata/:page/:size
 *   {
 *     hubCoverageId, serviceProviderHubId, postalCodeId,
 *     postalCode, country, state, city,
 *     serviceProviderName, hubName, hubAddress, hubPostalCode,
 *     orderTypeId, orderTypeName, serviceCategoryId, categoryName,
 *     priority, active,
 *     orderTypes,   e.g. "Installation | Repair | Replacement"
 *     priorities,   e.g. { "Repair.Basic": 1, "Repair.Complex": 1 }
 *   }
 */
export type Coverage = {
  hubCoverageId: number | null;
  serviceProviderHubId: number;
  postalCodeId: number;
  postalCode: string;
  country: string | null;
  state: string | null;
  city: string | null;
  serviceProviderName: string | null;
  hubName: string | null;
  hubAddress: string | null;
  hubPostalCode: string | null;
  orderTypeId: number | null;
  orderTypeName: string | null;
  serviceCategoryId: number | null;
  categoryName: string | null;
  priority: number | null;
  active: boolean;
  orderTypes: string | null;
  priorities: Record<string, number | null>;
  multiple?: boolean;   // <-- must be here
  orderTypeActiveStatus?: Record<string, boolean>;
};

/**
 * dash
 * ----
 * Shows a dash instead of an empty cell, so blank values still line up.
 *
 * @param v any cell value.
 * @returns the value, or "-" when it is null, undefined or blank.
 */
const dash = (v: unknown) =>
  v === null || v === undefined || v === "" ? "-" : (v as React.ReactNode);

/* ================= BASE (FIXED) COLUMNS =================
 * The columns that are always present, whatever the data looks like. The
 * priority columns after them are worked out per page (see below).
 */
const baseColumns: ColumnDef<Coverage>[] = [
  {
    header: "POSTAL CODE",
    accessorKey: "postalCode",
    enableSorting: true,
    cell: (info) => (
      <span className="font-mono">{(info.getValue() as string) || "-"}</span>
    ),
  },
  {
    header: "COUNTRY",
    accessorKey: "country",
    cell: (info) => dash(info.getValue()),
  },
  {
    header: "STATE",
    accessorKey: "state",
    cell: (info) => dash(info.getValue()),
  },
  {
    header: "CITY",
    accessorKey: "city",
    cell: (info) => dash(info.getValue()),
  },
  {
    header: "PARTNER NAME",
    accessorKey: "serviceProviderName",
    enableSorting: true,
    cell: (info) => {
      const v = info.getValue() as string | null;
      return v ? <strong>{v}</strong> : "-";
    },
  },

  {
    header: "Order Type",
    accessorKey: "orderTypes",
    enableSorting: true,
    cell: (info) => {
      const v = info.getValue() as string | null;
      return v ? <strong>{v}</strong> : "-";
    },
  },
  
  {
    header: "HUB NAME",
    accessorKey: "hubName",
    enableSorting: true,
    cell: (info) => {
      const v = info.getValue() as string | null;
      return v ? <span className="font-mono text-xs">{v}</span> : "-";
    },
  },
  {
    header: "HUB ADDRESS",
    accessorKey: "hubAddress",
    cell: (info) => {
      const v = (info.getValue() as string) || "-";
      return (
        <span className="block max-w-[200px] truncate" title={v}>
          {v}
        </span>
      );
    },
  },
  {
    header: "HUB POSTAL",
    accessorKey: "hubPostalCode",
    cell: (info) => {
      const v = info.getValue() as string | null;
      return v ? <span className="font-mono">{v}</span> : "-";
    },
  },
  
];

/* ================= DYNAMIC PRIORITY COLUMNS =================
 * Builds one grouped column per distinct Order Type found across the given
 * rows' `priorities` objects (e.g. "Repair", "Installation", "Replacement"),
 * each with one sub-column per distinct category under that order type
 * (e.g. "Basic", "Complex", "Simple"). A row missing a given cell renders
 * "-". Order types/categories are derived from whatever's present in
 * `rows`, so the table adapts automatically as new order types or
 * categories appear — no hardcoded list to maintain.
 *
 * @param rows the page of coverage rows currently on screen.
 * @returns one grouped column per order type, each holding its category
 *          sub-columns (and an Active sub-column when the data carries one).
 */
function buildPriorityColumns(rows: Coverage[] = []): ColumnDef<Coverage>[] {
  // Guard against a missing or malformed page of data.
  const safeRows = Array.isArray(rows) ? rows : [];

  // Collects "order type" -> ["category", "category", ...] as we scan the rows.
  const structure = new Map<string, string[]>();

  safeRows.forEach((row) => {
    const priorities = row.priorities ?? {};

    // Each key looks like "Repair.Basic", so split it into its two halves.
    Object.keys(priorities).forEach((key) => {
      const [orderType, category] = key.split(".");
      if (!orderType || !category) return; // skip anything malformed

      const existing = structure.get(orderType) ?? [];
      if (!existing.includes(category)) {
        existing.push(category); // remember each category only once
      }

      structure.set(orderType, existing);
    });
  });

  // Turn what we found into one grouped column per order type.
  return Array.from(structure.entries()).map(([orderType, categories]) => {
    // Check whether this order type exists in any row's active status object
    const hasActiveStatus = rows.some((row) =>
      Object.hasOwn(row.orderTypeActiveStatus ?? {}, orderType)
    );

    return {
      header: () => (
        <div
          style={{
            width: "100%",
            textAlign: "center",
            fontWeight: 600,
          }}
        >
          {orderType}
        </div>
      ),
      id: `group-${orderType}`,
      columns: [
        // Priority columns - one per category under this order type.
        ...categories.map((category) => {
          // The priorities object is keyed as "OrderType.Category".
          const key = `${orderType}.${category}`;

          return {
            header: category,
            id: key,
            accessorFn: (row: Coverage) => row.priorities?.[key] ?? null,
            cell: (info: any) => {
              const row = info.row.original;
              const priority = info.getValue();
              const isActive = row.orderTypeActiveStatus?.[key];

              if (priority === null || priority === undefined) {
                return "-";
              }

              return (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{priority}</span>
                  <span
                    className={`inline-block px-1.5 py-0.5 text-[10px] font-medium rounded whitespace-nowrap ${
                      isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              );
            },
          };
        }),

        // Active column (shown only if this order type has active status)
        ...(hasActiveStatus
          ? [
              {
                header: "Active",
                id: `${orderType}-active`,
                accessorFn: (row: Coverage) =>
                  row.orderTypeActiveStatus?.[orderType],
                cell: (info: any) => {
                  const active = info.getValue();

                  // Don't show "Inactive" when backend doesn't send this order type
                  if (active === undefined) {
                    return "-";
                  }

                  return (
                    <span
                      className={
                        active
                          ? "inline-block whitespace-nowrap px-2 py-0.5 text-xs rounded bg-green-100 text-green-700"
                          : "inline-block whitespace-nowrap px-2 py-0.5 text-xs rounded bg-red-100 text-red-700"
                      }
                    >
                      {active ? "● Active" : "● Inactive"}
                    </span>
                  );
                },
              },
            ]
          : []),
      ],
    };
  });
}

/**
 * getCoverageColumns
 * ------------------
 * Full column set for the Coverage table: fixed base columns plus dynamic
 * grouped priority columns derived from the current page's data.
 *
 * @param rows the page of coverage rows currently on screen.
 * @returns the complete column list for the table.
 */
export function getCoverageColumns(rows: Coverage[] = []): ColumnDef<Coverage>[] {
  return [...baseColumns, ...buildPriorityColumns(rows)];
}


/**
 * Builds the Add/Edit Coverage form fields.
 *
 * Cascade: 3PL Partner -> Hub Name -> Order Type (multi-select) -> for
 * every selected order type, one Min + one Max field per service category
 * returned for that order type (e.g. Repair.Basic, Repair.Complex,
 * Installation.Basic, ...). Field names for the dynamic ones follow the
 * pattern `cat_<orderTypeId>_<categoryId>_min` / `..._max` so the parent
 * page can reconstruct the `priorities` payload on submit.
 */
/** One choice in a dropdown: what the user sees, and the id we send back. */
export type Option = { label: string; value: number };

/** The three dropdown lists the Coverage form needs, loaded from the server. */
export type CoverageFormLookups = {
  partners: Option[];
  hubs: Option[];
  orderTypes: Option[];
};

/** One service category that a priority can be set against. */
export type ServiceCategory = {
  serviceCategoryId: number;
  categoryTypeId: number;
  categoryName: string; // e.g. "Basic", "Complex"
  generalPriority: number;
  active: boolean;
};

/** An order type together with the categories that belong to it. */
export type OrderTypeCategories = {
  orderTypeId: number;
  orderTypeName: string | null;
  partnerOrderMappingId: number | null;
  categories: ServiceCategory[];
};

/**
 * Builds the Add/Edit Coverage form fields.
 *
 * Cascade: 3PL Partner -> Hub Name -> Order Type (multi-select) -> for
 * every selected order type, one Min + one Max field per service category
 * returned for that order type (e.g. Repair.Basic, Repair.Complex,
 * Installation.Basic, ...). Field names for the dynamic ones follow the
 * pattern `cat_<orderTypeId>_<categoryId>_min` / `..._max` so the parent
 * page can reconstruct the `priorities` payload on submit.
 *
 * @param lookups               the partner, hub and order-type dropdown lists.
 * @param onPartnerChange       called with the new partner id so the page can
 *                              reload the hub list.
 * @param onHubChange           called with the new hub id so the page can
 *                              reload the order-type list.
 * @param onOrderTypeChange     called with the ticked order-type ids so the
 *                              page can load their service categories.
 * @param formData              the values currently in the form, used to grey
 *                              out fields whose parent has not been chosen yet.
 * @param isEdit                true when editing; partner, hub and postal code
 *                              are then shown as read-only text.
 * @param selectedOrderTypeIds  which order types the user has ticked.
 * @param categoriesByOrderType the categories loaded for each of those.
 * @returns the field list that DynamicForm renders.
 */
export const getCoverageFormConfig = (
  lookups: CoverageFormLookups,
  onPartnerChange: (id: number) => void,
  onHubChange: (hubId: number) => void,
  onOrderTypeChange: (orderTypeIds: number[]) => void,
  formData: any,
  isEdit: boolean,
  selectedOrderTypeIds: number[],
  categoriesByOrderType: Record<number, ServiceCategory[]>,
): Field[] => {
  // Start with the four fixed fields; the priority fields are added after.
  const fields: Field[] = [
    // Partner - a read-only label when editing, a dropdown when adding.
    isEdit
      ? {
          name: "serviceProviderName",
          label: "3PL Partner",
          type: "text",
          disabled: true,
        }
      : {
          name: "partnerId",
          label: "3PL Partner",
          type: "select",
          required: true,
          options: lookups.partners,
          onChange: onPartnerChange,
        },

    // Hub - stays greyed out until a partner has been chosen.
    isEdit
      ? {
          name: "hubName",
          label: "Hub Name",
          type: "text",
          disabled: true,
        }
      : {
          name: "serviceProviderHubId",
          label: "Hub Name",
          type: "select",
          required: true,
          options: lookups.hubs,
          disabled: !formData?.partnerId,
          onChange: onHubChange,
        },

    // Order Type — multi-select, populated once a hub is chosen
    {
      name: "orderTypeIds",
      label: "Order Type",
      type: "select",
      multiple: true,
      required: true,
      options: lookups.orderTypes,
      disabled: !formData?.serviceProviderHubId,
      onChange: onOrderTypeChange,
    },

    {
      name: "postalCode",
      label: "Postal Code",
      type: "text",
      required: true,
      max: 10,
      disabled: isEdit, // the postal code identifies the row, so it cannot change
    },
  ];

  // Dynamic Min/Max fields — one pair per category, per selected order type.
  selectedOrderTypeIds.forEach((otId) => {
    // Look the readable name up so the label reads "Repair - Basic".
    const otLabel =
      lookups.orderTypes.find((o) => o.value === otId)?.label ?? `Order Type ${otId}`;

    // Categories arrive one request per order type; may not have loaded yet.
    const categories = categoriesByOrderType[otId] ?? [];

    categories.forEach((cat: ServiceCategory) => {
      fields.push({
        name: `cat_${otId}_${cat.serviceCategoryId}`,
        label: `${otLabel} - ${cat.categoryName}`,
        type: "number",
        required: true,
        min: 1,
        max: 10,
      });
    });
  });

  fields.push({
    name: "active",
    label: "Active",
    type: "checkbox",
  });

  return fields;
};