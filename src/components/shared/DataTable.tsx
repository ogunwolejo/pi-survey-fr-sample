"use client";

import {
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type VisibilityState,
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";
import { useState } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, Search } from "lucide-react";

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  loading?: boolean;
  emptyMessage?: string;
  emptyAction?: { label: string; onClick: () => void };
  searchPlaceholder?: string;
  onSearch?: (value: string) => void;
  searchValue?: string;
  /** Rendered to the right of the search input (or right-aligned alone when no search) */
  filterSlot?: React.ReactNode;
  /** Called when a table row is clicked */
  onRowClick?: (row: T) => void;
  /** Server-side pagination */
  pagination?: {
    page: number;
    limit: number;
    total: number;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
  };
}

export function DataTable<T>({
  columns,
  data,
  loading,
  emptyMessage = "No records found",
  emptyAction,
  searchPlaceholder = "Search…",
  onSearch,
  searchValue = "",
  filterSlot,
  onRowClick,
  pagination,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility] = useState<VisibilityState>({});

  const table = useReactTable({
    data,
    columns,
    state: { sorting, columnFilters, columnVisibility },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    manualFiltering: true,
    manualSorting: false,
  });

  const totalPages = pagination ? Math.ceil(pagination.total / pagination.limit) || 1 : 1;

  return (
    <div className="w-full">
      {(onSearch || filterSlot) && (
        <div className="flex items-center gap-2 sm:gap-3 mb-4">
          {onSearch && (
            <div className="relative flex-1 md:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => onSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-4 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent md:w-[320px]"
              />
            </div>
          )}
          {filterSlot && (
            <div className={`flex items-center gap-2 sm:gap-3 shrink-0${onSearch ? " md:ml-auto" : ""}`}>
              {filterSlot}
            </div>
          )}
        </div>
      )}

      {/* Desktop table */}
      <div className="hidden md:block border border-border rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted border-b border-border">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    onClick={h.column.getToggleSortingHandler()}
                    className="px-4 py-3 text-left font-medium text-muted-foreground whitespace-nowrap select-none"
                    style={{ cursor: h.column.getCanSort() ? "pointer" : "default" }}
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {h.column.getCanSort() &&
                        (h.column.getIsSorted() === "asc" ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : h.column.getIsSorted() === "desc" ? (
                          <ChevronDown className="h-3 w-3" />
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-40" />
                        ))}
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border">
                  {columns.map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 w-full max-w-[120px] rounded bg-muted animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center">
                  <p className="text-muted-foreground">{emptyMessage}</p>
                  {emptyAction && (
                    <button
                      onClick={emptyAction.onClick}
                      className="mt-2 text-sm text-primary hover:underline"
                    >
                      {emptyAction.label}
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={`border-b border-border hover:bg-muted/50 transition-colors${onRowClick ? " cursor-pointer" : ""}`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile card view */}
      <div className="md:hidden space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="border border-border rounded-lg p-4 space-y-2 animate-pulse bg-card">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="h-3 w-1/2 rounded bg-muted" />
            </div>
          ))
        ) : table.getRowModel().rows.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">{emptyMessage}</p>
            {emptyAction && (
              <button onClick={emptyAction.onClick} className="mt-2 text-sm text-primary hover:underline">
                {emptyAction.label}
              </button>
            )}
          </div>
        ) : (
          table.getRowModel().rows.map((row) => (
            <div
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              className={`border border-border rounded-lg p-4 bg-card${onRowClick ? " cursor-pointer hover:bg-muted/50 transition-colors" : ""}`}
            >
              {row.getVisibleCells().map((cell) => {
                const header = typeof cell.column.columnDef.header === "string"
                  ? cell.column.columnDef.header
                  : cell.column.id;
                return (
                  <div key={cell.id} className="flex justify-between py-1 text-sm">
                    <span className="text-muted-foreground font-medium">{header}</span>
                    <span className="text-foreground text-right ml-2">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </span>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-muted-foreground">
          <span>
            {pagination.total === 0
              ? "No records"
              : `Showing ${Math.min((pagination.page - 1) * pagination.limit + 1, pagination.total)}–${Math.min(pagination.page * pagination.limit, pagination.total)} of ${pagination.total.toLocaleString()}`}
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {pagination.onLimitChange && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground shrink-0">Rows per page</span>
                <select
                  value={pagination.limit}
                  onChange={(e) => pagination.onLimitChange!(Number(e.target.value))}
                  aria-label="Records per page"
                  className="h-8 rounded border border-input bg-background px-2 text-sm text-foreground focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer"
                >
                  {[10, 25, 50, 100].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            )}
            <button
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-3 py-1 rounded border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Prev
            </button>
            <button
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              disabled={pagination.page >= totalPages}
              className="px-3 py-1 rounded border border-border hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
