"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api, ApiClientError } from "@/src/lib/api-client";
import { getStoredPageSize, setStoredPageSize } from "@/src/lib/page-size-storage";

const DEFAULT_LIMIT = 25;

export interface DashboardOptions {
  /** localStorage key suffix for persisting page size (e.g. "quotes"). */
  tableKey?: string;
  /** Initial page size when no stored preference exists. Defaults to 25. */
  initialLimit?: number;
}

export interface DashboardState<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  search: string;
  setSearch: (value: string) => void;
  page: number;
  setPage: (page: number) => void;
  limit: number;
  setLimit: (limit: number) => void;
  total: number;
  refetch: () => void;
}

/**
 * Generic hook for paginated, searchable, filterable dashboard lists.
 * Fetches from `endpoint` with server-side pagination and 300ms search debounce.
 *
 * IMPORTANT: Pass a stable `defaultFilters` reference (e.g. useMemo) to avoid
 * spurious re-fetches. Alternatively, use JSON.stringify-stable content — the hook
 * serialises filters internally for comparison.
 */
export function useDashboard<T>(
  endpoint: string,
  defaultFilters?: Record<string, string>,
  options?: DashboardOptions
): DashboardState<T> {
  const tableKey = options?.tableKey;

  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearchInternal] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [tick, setTick] = useState(0);

  const resolvedInitialLimit = tableKey
    ? getStoredPageSize(tableKey)
    : (options?.initialLimit ?? DEFAULT_LIMIT);

  const [limit, setLimitInternal] = useState(resolvedInitialLimit);

  // Serialise filters for stable dependency comparison (avoids object reference churn)
  const filtersStr = JSON.stringify(defaultFilters ?? {});

  // Debounce search input — also resets to page 1
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset to page 1 when filters change
  const prevFiltersRef = useRef(filtersStr);
  useEffect(() => {
    if (prevFiltersRef.current !== filtersStr) {
      prevFiltersRef.current = filtersStr;
      setPage(1);
    }
  }, [filtersStr]);

  const setSearch = useCallback((value: string) => setSearchInternal(value), []);
  const refetch = useCallback(() => setTick((t) => t + 1), []);

  const setLimit = useCallback(
    (newLimit: number) => {
      setLimitInternal(newLimit);
      setPage(1);
      if (tableKey) {
        setStoredPageSize(tableKey, newLimit);
      }
    },
    [tableKey]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const filters = JSON.parse(filtersStr) as Record<string, string>;
    const params: Record<string, string | number | boolean | undefined> = {
      ...filters,
      page,
      limit,
    };
    if (debouncedSearch) params.search = debouncedSearch;

    api
      .get<T[]>(api.buildUrl(endpoint, params))
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res.data) ? res.data : [];
        setData(items);
        setTotal(res.meta?.total ?? items.length);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : "Failed to load data");
        setData([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, debouncedSearch, page, limit, tick, filtersStr]);

  return { data, loading, error, search, setSearch, page, setPage, limit, setLimit, total, refetch };
}
