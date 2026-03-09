"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { api } from "@/src/lib/api-client";
import type { OrderSearchResult } from "@/src/types/payment";

const DEBOUNCE_MS = 300;
const MIN_CHARS = 2;

export function useOrderSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<OrderSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (q: string) => {
    if (q.length < MIN_CHARS) {
      setResults([]);
      setLoading(false);
      return;
    }

    const id = ++fetchIdRef.current;

    setLoading(true);
    setError(null);

    try {
      const res = await api.get<OrderSearchResult[]>(
        `/api/orders/search?q=${encodeURIComponent(q)}&limit=10`,
      );
      if (id === fetchIdRef.current) {
        setResults(res.data);
      }
    } catch (err) {
      if (id === fetchIdRef.current) {
        setError(err instanceof Error ? err.message : "Search failed");
        setResults([]);
      }
    } finally {
      if (id === fetchIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (query.length < MIN_CHARS) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(() => {
      void search(query);
    }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, search]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const clear = useCallback(() => {
    setQuery("");
    setResults([]);
    setError(null);
    setLoading(false);
  }, []);

  return { query, setQuery, results, loading, error, clear };
}
