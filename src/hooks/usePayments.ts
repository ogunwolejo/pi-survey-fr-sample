"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api, ApiClientError } from "@/src/lib/api-client";
import type {
  PaymentListItem,
  PaymentDetail,
  PaymentSummary,
  OrderPaymentInfo,
  JobPaymentInfo,
  CollectQBResponse,
  CollectCheckResponse,
} from "@/src/types/payment";

// ─── Payment List Hook ───────────────────────────────────────────────────────

export interface PaymentListFilters {
  search?: string;
  payment_method?: string;
  status?: string;
  source?: string;
  date_from?: string;
  date_to?: string;
  entity_type?: string;
  sort?: string;
  order?: string;
}

export interface UsePaymentListReturn {
  data: PaymentListItem[];
  loading: boolean;
  error: string | null;
  page: number;
  setPage: (p: number) => void;
  limit: number;
  setLimit: (l: number) => void;
  total: number;
  filters: PaymentListFilters;
  setFilters: (f: PaymentListFilters) => void;
  refetch: () => void;
}

export function usePaymentList(initialLimit = 25): UsePaymentListReturn {
  const [data, setData] = useState<PaymentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(initialLimit);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<PaymentListFilters>({});
  const fetchId = useRef(0);

  const fetch = useCallback(async () => {
    const id = ++fetchId.current;
    setLoading(true);
    setError(null);

    try {
      const url = api.buildUrl("/api/payments", {
        page,
        limit,
        ...filters,
      });
      const res = await api.get<PaymentListItem[]>(url);
      if (id !== fetchId.current) return;
      setData(res.data);
      setTotal(res.meta?.total ?? 0);
    } catch (err) {
      if (id !== fetchId.current) return;
      setError(err instanceof ApiClientError ? err.message : "Failed to load payments");
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, [page, limit, filters]);

  useEffect(() => { fetch(); }, [fetch]);

  return {
    data,
    loading,
    error,
    page,
    setPage,
    limit,
    setLimit,
    total,
    filters,
    setFilters,
    refetch: fetch,
  };
}

// ─── Payment Detail Hook ─────────────────────────────────────────────────────

export function usePaymentDetail(id: string | null) {
  const [data, setData] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PaymentDetail>(`/api/payments/${id}`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load payment");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ─── Payment Summary Hook ────────────────────────────────────────────────────

export function usePaymentSummary() {
  const [data, setData] = useState<PaymentSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    try {
      const res = await api.get<PaymentSummary>("/api/payments/summary");
      setData(res.data);
    } catch {
      // Summary is non-critical — silent fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, refetch: fetch };
}

// ─── Order Payment Info Hook ─────────────────────────────────────────────────

export function useOrderPayments(orderId: string | null) {
  const [data, setData] = useState<OrderPaymentInfo | null>(null);
  const [loading, setLoading] = useState(!!orderId);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<OrderPaymentInfo>(`/api/orders/${orderId}/payments`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load payment info");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ─── Job Payment Info Hook ───────────────────────────────────────────────────

export function useJobPayments(jobId: string | null) {
  const [data, setData] = useState<JobPaymentInfo | null>(null);
  const [loading, setLoading] = useState(!!jobId);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<JobPaymentInfo>(`/api/jobs/${jobId}/payments`);
      setData(res.data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load payment info");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

// ─── Collect Payment API calls ───────────────────────────────────────────────

export async function collectQuickbooksPayment(
  orderId: string,
  amount: number,
  jobId?: string | null,
  breakdown?: Record<string, unknown>,
): Promise<CollectQBResponse> {
  const res = await api.post<CollectQBResponse>("/api/payments/collect/quickbooks", {
    orderId,
    jobId: jobId ?? null,
    amount,
    ...breakdown,
  });
  return res.data;
}

export async function sendQuickbooksInvoiceEmail(
  invoiceId: string,
  email: string,
): Promise<void> {
  await api.post("/api/payments/collect/quickbooks/email", { invoiceId, email });
}

export async function collectCheckPayment(
  orderId: string,
  data: {
    amount: number;
    checkNumber: string;
    checkDate: string;
    bankName?: string;
    memo?: string;
  },
  jobId?: string | null,
): Promise<CollectCheckResponse> {
  const res = await api.post<CollectCheckResponse>("/api/payments/collect/check", {
    orderId,
    jobId: jobId ?? null,
    ...data,
  });
  return res.data;
}
