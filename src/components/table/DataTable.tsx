/* ********************************************************************************************
 *   COPYRIGHT (C) 2026 TONAL
 *   The reproduction, transmission or use of this document/file or its
 *   contents is not permitted without  written authorization.
 *   Offenders will be liable for damages. All rights reserved.
 *---------------------------------------------------------------------------
 *   Purpose:  DataTable.tsx file - reusable table with search, sorting, paging and row actions
 *   Project:  Tonal Order Assignment Tool
 *   Version:  2.0
 *   Compiler: REACT + VITE
 *   IDE:      VS Code
 ********************************************************************************************/
/**
 * DataTable.tsx — Generic, reusable data table (@tanstack/react-table).
 *
 * Renders a typed dataset with optional debounced search, status filter,
 * server-driven pagination, and column sorting (onSort/onPageChange callbacks),
 * plus add/header/toolbar action slots and a per-row actions renderer. Sticky
 * header with mobile card layout; shows the Loader overlay while fetching. Uses antd inputs.
 */
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useMemo, useState, useEffect } from "react";
import { Input, Button, Select } from "antd";
import Loader from "../layout/Loader";
import { usePermissions } from "../../utils/permissions";

// Columns may carry a custom `name` used as the stable sort key.
type ColumnDefWithName<T> = ColumnDef<T> & { name?: string };

/**
 * Everything a page can hand to the table. Almost all of it is optional, so a
 * simple read-only list needs only `data` and `columns`.
 */
type Props<T> = {
  title?: string; // heading above the table
  description?: string; // one line of explanation under the heading
  data: T[]; // the rows to show (already fetched by the page)
  columns: ColumnDefWithName<T>[]; // column definitions from src/data

  loading?: boolean; // true to show the spinner overlay

  search?: boolean; // show the search box
  pagination?: boolean; // show the page controls
  sorting?: boolean; // allow clicking headers to sort

  total?: number; // total rows on the server, for the page count
  pageNo?: number; // which page is showing, starting at 1
  pageSize?: number; // how many rows per page
  onPageChange?: (page: number) => void; // page number changed
  onPageSizeChange?: (size: number) => void; // rows-per-page changed

  actions?: (row: T) => React.ReactNode; // buttons for each row
  /**
   * Row actions are assumed to be mutations (Edit / Activate / Deactivate), so
   * the whole Actions column — header included — is dropped for read-only
   * (OA_VIEWER) users. Set this on tables whose actions are read-only too
   * (view links, drill-downs) to keep the column visible for them.
   */
  viewerActions?: boolean;

  onAdd?: () => void; // handler for the Add button
  addButtonLabel?: string; // text on the Add button

  onSearch?: (value: string) => void; // search text changed (debounced)
  onStatusChange?: (value: string) => void; // status filter changed
  searchValue?: string; // search text held by the page
  statusValue?: string; // status filter held by the page
  onSort?: (sortBy: string, sortDir: string) => void; // a header was clicked
  filters?: React.ReactNode; // extra filter controls
  headerActions?: React.ReactNode; // extra buttons beside the title
  toolbarActions?: React.ReactNode; // extra buttons in the toolbar row
};

/**
 * getHeaderLabel
 * --------------
 * Works out the text to use as a column's label on the mobile card layout,
 * where each value is shown next to its heading.
 *
 * @param cell the cell being rendered.
 * @returns the header text, or the column id when the header is a component.
 */
function getHeaderLabel(cell: any): string {
  const header = cell.column.columnDef.header;
  if (typeof header === "string") {
    return header;
  }
  // Some columns render a custom header component instead of plain text.
  return cell.column.id;
}

/* Guard rails for the "rows per page" box, which the user can type into. */
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 2000;
const HEADER_HEIGHT = 44; // used to keep the sticky header lined up

/**
 * DataTable
 * ---------
 * The one table component every list screen in the app uses. It handles the
 * shared behaviour — searching, sorting, paging, row buttons, the loading
 * overlay and the mobile card layout — so each page only has to fetch data and
 * say which columns to show.
 *
 * Searching, sorting and paging are all done on the server: this component
 * reports what the user did through its callbacks, and the page re-fetches.
 *
 * @param props see the Props type above.
 * @returns the complete table with its toolbar and paging controls.
 */
function DataTable<T>({
  title,
  description,
  data,
  columns,

  loading = false,
  search = false,
  pagination = false,
  sorting = false,
  total = 0,
  pageNo = 1,
  pageSize = 20,
  onPageChange,
  onPageSizeChange,
  actions,
  viewerActions = false,
  onAdd,
  addButtonLabel,
  onSearch,
  onStatusChange,
  searchValue = "",
  statusValue,
  onSort,
  filters,
  headerActions,
  toolbarActions,
}: Props<T>) {
  // Read-only (OA_VIEWER) users don't get the Add button, and the Actions
  // column is hidden outright (header included) unless its actions are
  // read-only — otherwise they'd stare at an empty column.
  const { canMutate } = usePermissions();
  const rowActions = canMutate || viewerActions ? actions : undefined;

  // Which column the user clicked to sort by, and in which direction.
  const [sortingState, setSorting] = useState<SortingState>([]);

  // The rows-per-page box is typed into, so it needs its own copy of the
  // value until the user stops typing (see the debounce effect below).
  const [localPageSize, setLocalPageSize] = useState(pageSize);

  /* ✅ Local search input — debounced before notifying parent */
  const [localSearch, setLocalSearch] = useState(searchValue);

  // Stops the debounce from firing a needless search on the very first render.
  const [didMountSearch, setDidMountSearch] = useState(false);

  // ✅ Give every column an explicit `id` = its custom `name`, so TanStack's
  // sorting state key is a stable field name instead of falling back to the
  // display `header` text.
  // ✅ Give every column an explicit `id` = its custom `name`, so TanStack's
  // sorting state key is a stable field name instead of falling back to the
  // display `header` text.
  const columnsWithId = useMemo<ColumnDef<T>[]>(
    () =>
      columns.map((col) => ({
        ...col,
        id: col.name ?? col.id,
      })) as ColumnDef<T>[],
    [columns],
  );

  // Sync parent → local (when parent resets/clears externally)
  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  // Debounce: fire onSearch 400ms after user stops typing.
  // Without this the page would call the API on every single keystroke.
  useEffect(() => {
    // Skip the very first run - nothing has been typed yet.
    if (!didMountSearch) {
      setDidMountSearch(true);
      return;
    }

    // Nothing actually changed, so there is no need to re-fetch.
    if (localSearch === searchValue) return;

    const timer = setTimeout(() => {
      onSearch?.(localSearch);
    }, 400);

    // Cancel the pending search if another key is pressed first.
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Keep the local rows-per-page value in step when the parent changes it.
  useEffect(() => {
    setLocalPageSize(pageSize);
  }, [pageSize]);

  // Debounce the rows-per-page box the same way, and keep the number sane.
  useEffect(() => {
    const timer = setTimeout(() => {
      // Clamp whatever was typed into the allowed range.
      const safePageSize = Math.min(
        MAX_PAGE_SIZE,
        Math.max(MIN_PAGE_SIZE, localPageSize),
      );

      // Only tell the parent when the value really changed.
      if (safePageSize !== pageSize) {
        onPageSizeChange?.(safePageSize);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [localPageSize, pageSize, onPageSizeChange]);

  // Tell the parent whenever the user clicks a column header, so it can
  // re-fetch the data sorted by that column.
  useEffect(() => {
    if (!sorting || sortingState.length === 0) return;

    const sort = sortingState[0]; // only one column is sorted at a time
    const sortBy = sort.id; // now the column's `name`, e.g. "orderType", "active"
    const sortDir = sort.desc ? "desc" : "asc";

    onSort?.(sortBy, sortDir);
  }, [sortingState]);

  // Build the TanStack table instance that turns rows + columns into markup.
  const table = useReactTable({
    data,
    columns: columnsWithId,
    state: {
      sorting: sorting ? sortingState : [],
    },
    // "manual" means the server does the sorting; we only record the click.
    manualSorting: true,
    onSortingChange: sorting ? setSorting : undefined,
    getCoreRowModel: getCoreRowModel(),
  });

  // How many pages the server's total row count works out to.
  const totalPages = Math.ceil(total / pageSize);

  /**
   * The page numbers to draw in the pager. Only a window of five is shown,
   * centred on the current page, so a large table does not produce a row of
   * hundreds of buttons.
   */
  const pages = useMemo(() => {
    const visiblePages = 5;

    // Try to keep the current page in the middle of the window.
    let start = Math.max(1, pageNo - 2);
    let end = Math.min(totalPages, start + visiblePages - 1);

    // Near the end there is nothing to the right, so shift the window back.
    if (end - start < visiblePages - 1) {
      start = Math.max(1, end - visiblePages + 1);
    }

    const range = [];
    for (let i = start; i <= end; i++) range.push(i);
    return range;
  }, [pageNo, totalPages]);

  // First load: show only the spinner, since there is no table to cover yet.
  if (loading && data.length === 0) {
    return <Loader loading={loading} />;
  }

  return (
    <div className="min-h-screen">
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          {description && <p className="page-sub">{description}</p>}
        </div>

        <div className="flex items-center gap-2">
          {headerActions}
          {onAdd && canMutate && (
            <Button
              className="bg-accent text-white p-4 font-semibold"
              onClick={onAdd}
            >
              {addButtonLabel || "+ Add"}
            </Button>
          )}
        </div>
      </div>

      <div className="table-wrap">
        {(search || filters || onStatusChange || toolbarActions) && (
          <div className="table-toolbar">
            {filters}

            {search && (
              <div className="oa-search">
                <Input
                  placeholder="Search..."
                  value={localSearch}
                  allowClear
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="w-[220px]"
                  prefix={<span className="oa-search-icon">🔍</span>}
                />
              </div>
            )}

            {onStatusChange && (
              <Select
                value={statusValue}
                onChange={(val) => onStatusChange(val)}
                options={[
                  { value: "all", label: "All" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
                className="w-[220px]"
              />
            )}

            {toolbarActions && (
              <div className="flex items-center gap-2">{toolbarActions}</div>
            )}
          </div>
        )}

        {/* TABLE — sticky header, scrolling body */}
        <div className="relative">
          <Loader loading={loading} />

          <div
            className="overflow-y-auto overflow-x-auto thin-scroll"
            style={{ maxHeight: "calc(100vh - 360px)", minHeight: 220 }}
          >
            <table className="w-full text-sm">
              <thead className="hidden md:table-header-group">
                {table.getHeaderGroups().map((headerGroup, groupIdx) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      if (header.isPlaceholder) {
                        const isGroupHeader = header.colSpan > 1;

                        return (
                          <th
                            key={header.id}
                            colSpan={header.colSpan}
                            style={{
                              position: "sticky",
                              top: groupIdx * 44,
                              zIndex: 100 - groupIdx,

                              background: isGroupHeader
                                ? "var(--surface2)"
                                : "var(--bg)",

                              color: "var(--text3)",

                              textAlign: isGroupHeader ? "center" : "left",

                              border: isGroupHeader
                                ? "1px solid var(--border)"
                                : undefined,

                              boxShadow: "inset 0 -1px 0 var(--border)",
                            }}
                          />
                        );
                      }
                      const isGroupHeader = header.colSpan > 1;
                      const canSort = sorting && header.column.getCanSort();
                      return (
                        <th
                          key={header.id}
                          colSpan={header.colSpan}
                          className={`text-left px-4 py-3 select-none hover:bg-[var(--surface2)] ${
                            canSort ? "cursor-pointer" : "cursor-default"
                          }`}
                          onClick={
                            canSort
                              ? header.column.getToggleSortingHandler()
                              : undefined
                          }
                          style={{
                            position: "sticky",
                            top: groupIdx * HEADER_HEIGHT,
                            zIndex: 100 - groupIdx,

                            background: isGroupHeader
                              ? "var(--surface2)"
                              : "var(--bg)",

                            color: "var(--text3)",

                            textAlign: isGroupHeader ? "center" : "left",

                            border: "1px solid var(--border)",

                            boxShadow: "inset 0 -1px 0 var(--border)",
                          }}
                        >
                          <div
                            className={`flex items-center ${
                              header.colSpan > 1
                                ? "justify-center"
                                : "justify-start"
                            }`}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {canSort && (
                              <span className="ml-1 text-gray-400 text-xs">
                                {{
                                  asc: "▲",
                                  desc: "▼",
                                }[header.column.getIsSorted() as string] ?? "⇅"}
                              </span>
                            )}
                          </div>
                        </th>
                      );
                    })}
                    {rowActions && groupIdx === 0 && (
                      <th
                        rowSpan={table.getHeaderGroups().length}
                        className="text-left px-4 py-3"
                        style={{
                          position: "sticky",
                          top: 0,
                          zIndex: 10,
                          background: "var(--bg)",
                          boxShadow: "inset 0 -1px 0 var(--border)",
                          color: "var(--text3)",
                        }}
                      >
                        Actions
                      </th>
                    )}
                  </tr>
                ))}
              </thead>

              <tbody>
                {table.getRowModel().rows.map((row, rowIdx) => (
                  <tr
                    key={row.id}
                    className="border-t border-gray-100 md:table-row block hover:bg-[var(--surface2)]"
                    style={{
                      background:
                        rowIdx % 2 === 0 ? "white" : "rgba(248,250,252,0.6)",
                    }}
                  >
                    <td className="block md:hidden w-full">
                      <div className="flex flex-col divide-y">
                        {row.getVisibleCells().map((cell) => (
                          <div
                            key={cell.id}
                            className="flex justify-between px-4 py-2"
                          >
                            <span className="text-gray-500 text-sm w-1/2">
                              {getHeaderLabel(cell)}
                            </span>
                            <span className="text-sm w-1/2 text-right">
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </span>
                          </div>
                        ))}
                        {rowActions && (
                          <div className="px-4 py-2 flex justify-end">
                            {rowActions(row.original)}
                          </div>
                        )}
                      </div>
                    </td>

                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="hidden md:table-cell px-4 py-2.5"
                        style={{
                          borderLeft: "1px solid var(--border)",
                          borderRight: "1px solid var(--border)",
                        }}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}

                    {rowActions && (
                      <td className="hidden md:table-cell px-4 py-2.5">
                        {rowActions(row.original)}
                      </td>
                    )}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && !loading && (
                  <tr>
                    <td
                      colSpan={
                        table.getAllColumns().length + (rowActions ? 1 : 0)
                      }
                      className="text-center text-gray-400 py-10 text-sm"
                    >
                      No records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PAGINATION */}
        {pagination && (
          <div className="oa-pagination">
            <div className="flex items-center gap-2 text-xs text-gray-600 font-medium">
              <span>Rows per page</span>
              <Input
                type="number"
                value={localPageSize}
                min={MIN_PAGE_SIZE}
                max={MAX_PAGE_SIZE}
                onChange={(e) => {
                  const value = Number(e.target.value);

                  if (Number.isNaN(value)) {
                    setLocalPageSize(MIN_PAGE_SIZE);
                    return;
                  }

                  setLocalPageSize(
                    Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, value)),
                  );
                }}
                onBlur={() => {
                  setLocalPageSize((prev) =>
                    Math.min(MAX_PAGE_SIZE, Math.max(MIN_PAGE_SIZE, prev)),
                  );
                }}
                className="w-16 text-xs"
              />
            </div>

            <div className="oa-page-info">
              Showing{" "}
              <strong>
                {total === 0 ? 0 : pageNo * pageSize - pageSize + 1}
              </strong>
              –<strong>{Math.min(pageNo * pageSize, total)}</strong> of{" "}
              <strong>{total}</strong>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                disabled={pageNo === 1}
                onClick={() => onPageChange?.(pageNo - 1)}
                className="oa-page-btn"
                aria-label="Previous page"
              >
                <span className="oa-page-arrow">‹</span>
              </button>

              {pages.map((p) => (
                <button
                  key={p}
                  onClick={() => onPageChange?.(p)}
                  className={`oa-page-btn ${p === pageNo ? "active" : ""}`}
                >
                  {p}
                </button>
              ))}

              <button
                disabled={pageNo === totalPages || totalPages === 0}
                onClick={() => onPageChange?.(pageNo + 1)}
                className="oa-page-btn"
                aria-label="Next page"
              >
                <span className="oa-page-arrow">›</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DataTable;