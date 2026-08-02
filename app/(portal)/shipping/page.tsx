"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Package, Truck, CheckCircle2, Mail, PackageCheck } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useDashboard } from "@/src/hooks/useDashboard";
import { useSocket } from "@/src/hooks/useSocket";
import { MetricCard, MetricCardGroup } from "@/src/components/shared/MetricCard";
import { DataTable } from "@/src/components/shared/DataTable";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { Skeleton } from "@/src/components/ui/skeleton";
import type { ColumnDef } from "@tanstack/react-table";

interface ShippingTask {
  id: string;
  job: {
    id: string;
    jobNumber: string;
  };
  recipientName: string;
  mailingAddress: string;
  mailingCity: string;
  mailingState: string;
  carrier: string;
  status: string;
  createdAt: string;
  paymentRequired: boolean;
  shippingFee: number;
  lateFee: number;
  balanceRemaining: number;
  order: {
    id: string;
    orderNumber: string;
    balanceRemaining: number | string;
  };
}

interface ShippingSummary {
  pending: number;
  ready_to_ship: number;
  shipped_today: number;
  by_carrier: { usps: number; fedex: number };
}

export default function ShippingPage() {
  const [summary, setSummary] = useState<ShippingSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [labelLoading, setLabelLoading] = useState<string | null>(null);
  const [paymentEmailLoading, setPaymentEmailLoading] = useState<string | null>(null);
  const [completionLoading, setCompletionLoading] = useState<string | null>(null);
  const { joinRoom, on } = useSocket();

  const {
    data: tasks,
    loading,
    error,
    page,
    setPage,
    limit,
    setLimit,
    total,
    refetch,
  } = useDashboard<ShippingTask>("/api/shipping", undefined, { tableKey: "shipping" });

  const fetchSummary = useCallback(() => {
    setSummaryLoading(true);
    api
      .get<ShippingSummary>("/api/shipping/summary")
      .then((res) => setSummary(res.data))
      .catch(() => null)
      .finally(() => setSummaryLoading(false));
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    joinRoom("dashboard:shipping");
    const off = on("dashboard:shipping", () => {
      refetch();
      fetchSummary();
    });
    return off;
  }, [joinRoom, on, refetch, fetchSummary]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === tasks.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(tasks.map((t) => t.id)));
    }
  };

  const bulkMarkShipped = async () => {
    if (selected.size === 0) return;
    setBulkLoading(true);
    try {
      await api.post("/api/shipping/bulk-mark", { ids: Array.from(selected) });
      setSelected(new Set());
      refetch();
      fetchSummary();
    } catch (err) {
      console.error(err);
    } finally {
      setBulkLoading(false);
    }
  };

  const openLabel = async (id: string) => {
    setLabelLoading(id);
    try {
      const res = await api.get<{ url: string }>(`/api/shipping/${id}/label`);
      window.open(res.data.url, "_blank");
    } catch {
      // swallow — label endpoint may redirect directly
    } finally {
      setLabelLoading(null);
    }
  };

  const sendPaymentEmail = async (id: string) => {
    setPaymentEmailLoading(id);
    try {
      await api.post(`/api/shipping/${id}/send-payment-email`);
      refetch();
    } catch (err) {
      console.error(err);
    } finally {
      setPaymentEmailLoading(null);
    }
  };

  const completeShipment = async (id: string) => {
    setCompletionLoading(id);
    try {
      await api.put(`/api/shipping/${id}/mark-shipped`, {});
      refetch();
      fetchSummary();
    } catch (err) {
      console.error(err);
    } finally {
      setCompletionLoading(null);
    }
  };

  const columns: ColumnDef<ShippingTask>[] = [
    {
      id: "select",
      header: () => (
        <input
          type="checkbox"
          checked={selected.size === tasks.length && tasks.length > 0}
          onChange={toggleSelectAll}
          className="rounded border-border"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={selected.has(row.original.id)}
          onChange={() => toggleSelect(row.original.id)}
          className="rounded border-border"
        />
      ),
      enableSorting: false,
    },
    {
      id: "jobNumber",
      header: "Job #",
      cell: ({ row }) => (
        <Link
          href={`/jobs/${row.original.job.id}`}
          className="font-mono text-sm font-semibold text-[#FF8401] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-sm"
        >
          {row.original.job.jobNumber}
        </Link>
      ),
    },
    {
      accessorKey: "recipientName",
      header: "Recipient",
      cell: ({ getValue }) => (
        <span className="font-medium text-foreground">{getValue<string>()}</span>
      ),
    },
    {
      id: "address",
      header: "Address",
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {[row.original.mailingAddress, row.original.mailingCity, row.original.mailingState]
            .filter(Boolean)
            .join(", ")}
        </span>
      ),
    },
    {
      accessorKey: "carrier",
      header: "Carrier",
      cell: ({ getValue }) => (
        <span className="uppercase text-xs font-bold tracking-wider text-foreground">
          {getValue<string>()}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ getValue }) => <StatusBadge status={getValue<string>()} />,
    },
    {
      id: "payment",
      header: "Payment",
      cell: ({ row }) => {
        const balanceRemaining = Number(row.original.balanceRemaining ?? row.original.order.balanceRemaining);
        const outstanding = balanceRemaining > 0.005;
        if (!outstanding) {
          return <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Cleared</span>;
        }
        const isSending = paymentEmailLoading === row.original.id;
        return (
          <div className="flex flex-col items-start gap-1.5">
            <span className="inline-flex rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
              ${balanceRemaining.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} due
            </span>
            <button
              type="button"
              onClick={() => sendPaymentEmail(row.original.id)}
              disabled={isSending}
              className="text-xs font-semibold text-[#FF8401] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? "Sending…" : "Send payment email"}
            </button>
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ getValue }) => (
        <span className="text-muted-foreground text-sm">
          {new Date(getValue<string>()).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const isPaid = Number(row.original.balanceRemaining ?? row.original.order.balanceRemaining) <= 0.005;
        if (row.original.status === "shipped") {
          return <span className="text-xs font-medium text-emerald-700">Completed</span>;
        }
        if (isPaid) {
          const isCompleting = completionLoading === row.original.id;
          return (
            <button
              type="button"
              onClick={() => completeShipment(row.original.id)}
              disabled={isCompleting}
              className="text-xs font-semibold text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCompleting ? "Completing…" : "Mark completed"}
            </button>
          );
        }
        return (
          <button
            onClick={() => openLabel(row.original.id)}
            disabled={labelLoading === row.original.id}
            className="text-xs text-[#FF8401] hover:underline font-medium disabled:opacity-50"
          >
            {labelLoading === row.original.id ? "Loading…" : "Label"}
          </button>
        );
      },
      enableSorting: false,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Shipping Queue</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {loading ? "Loading…" : `${total.toLocaleString()} total shipments`}
          </p>
        </div>
        {selected.size > 0 && (
          <button
            onClick={bulkMarkShipped}
            disabled={bulkLoading}
            className="flex items-center gap-2 px-4 py-2 bg-[#FF8401] text-white text-sm font-semibold rounded-lg hover:bg-[#e67700] disabled:opacity-50 transition-colors"
          >
            <CheckCircle2 className="h-4 w-4" />
            {bulkLoading ? "Marking…" : `Mark ${selected.size} Shipped`}
          </button>
        )}
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">{error}</p>
      )}

      {summaryLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : (
        summary && (
          <MetricCardGroup>
            <MetricCard
              title="Pending"
              value={summary.pending}
              icon={<Package className="h-5 w-5" />}
            />
            <MetricCard
              title="Ready to Ship"
              value={summary.ready_to_ship}
              icon={<PackageCheck className="h-5 w-5" />}
            />
            <MetricCard
              title="Shipped Today"
              value={summary.shipped_today}
              icon={<CheckCircle2 className="h-5 w-5" />}
              trend="up"
            />
            <MetricCard
              title="FedEx"
              value={summary.by_carrier.fedex}
              icon={<Truck className="h-5 w-5" />}
            />
            <MetricCard
              title="USPS"
              value={summary.by_carrier.usps}
              icon={<Mail className="h-5 w-5" />}
            />
          </MetricCardGroup>
        )
      )}

      <div className="bg-card border border-border rounded-xl">
        <div className="px-4 pt-4 pb-2 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">All Shipments</h2>
          {selected.size > 0 && (
            <span className="text-xs text-muted-foreground">
              {selected.size} selected
            </span>
          )}
        </div>
        <div className="p-4">
          <DataTable
            columns={columns}
            data={tasks}
            loading={loading}
            emptyMessage="No shipments in queue"
            pagination={{ page, limit, total, onPageChange: setPage, onLimitChange: setLimit }}
          />
        </div>
      </div>
    </div>
  );
}
