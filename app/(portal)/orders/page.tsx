"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardList, CreditCard, FlaskConical, Truck, AlertTriangle, DollarSign, Plus } from "lucide-react";

import { NewOrderModal } from "@/src/components/orders/NewOrderModal";
import { PaymentIndicator } from "@/src/components/orders/PaymentIndicator";
import { OrderStatus } from "@/src/enums/order-status";

import { useDashboard } from "@/src/hooks/useDashboard";
import { useSocket } from "@/src/hooks/useSocket";
import { DataTable } from "@/src/components/shared/DataTable";
import { MetricCard, MetricCardGroup } from "@/src/components/shared/MetricCard";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { api } from "@/src/lib/api-client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { getLabelByValue, SURVEY_TYPE_OPTIONS } from "@/src/components/shared/form-constants";

interface PaymentInfo {
  status: "paid" | "partial" | "unpaid";
  amountPaid: number;
  totalAmount: number;
  percentage: number;
  paymentTermsLabel: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  client: { id: string; firstName: string; lastName: string; email: string } | null;
  propertyAddressLine1: string;
  propertyAddressLine2?: string | null;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  propertyCountry: string;
  surveyType: string;
  dueDate?: string | null;
  isRush: boolean;
  team?: string;
  paymentInfo?: PaymentInfo | null;
}

interface OrderSummary {
  draft: number;
  pending_payment: number;
  research_queued: number;
  research_in_progress: number;
  ready_for_field: number;
  overdue: number;
}


const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: OrderStatus.DRAFT, label: "Draft" },
  { value: OrderStatus.PENDING_CONTRACT, label: "Pending Contract" },
  { value: OrderStatus.PENDING_PAYMENT, label: "Pending Payment" },
  { value: OrderStatus.RESEARCH_QUEUED, label: "Research Queued" },
  { value: OrderStatus.RESEARCH_IN_PROGRESS, label: "Research In Progress" },
  { value: OrderStatus.RESEARCH_COMPLETE, label: "Research Complete" },
  { value: OrderStatus.READY_FOR_FIELD, label: "Ready for Field" },
];

const COLUMNS: ColumnDef<Order>[] = [
  {
    accessorKey: "orderNumber",
    header: "Order #",
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Link
          href={`/orders/${row.original.id}`}
          className="font-mono text-primary hover:underline font-medium"
        >
          {row.original.orderNumber}
        </Link>
        {row.original.isRush && (
          <span className="text-[10px] font-bold tracking-wider text-destructive bg-destructive/10 px-1.5 py-0.5 rounded uppercase">
            Rush
          </span>
        )}
      </div>
    ),
  },
  {
    accessorKey: "client",
    header: "Client",
    cell: ({ row }) => {
      const c = row.original.client;
      if (!c) return <span className="text-muted-foreground">—</span>;
      return <span className="font-medium">{`${c.firstName} ${c.lastName}`.trim() || c.email}</span>;
    },
  },
  {
    accessorKey: "propertyAddressLine1",
    header: "Address",
    cell: ({ row }) => {
      const { propertyAddressLine1, propertyCity } = row.original;
      return (
        <span className="text-muted-foreground text-sm">
          {propertyAddressLine1 ? `${propertyAddressLine1}, ${propertyCity}` : "—"}
        </span>
      );
    },
  },
  {
    accessorKey: "propertyCountry",
    header: "Country",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {row.original.propertyCountry || "—"}
      </span>
    ),
  },
  {
    accessorKey: "surveyType",
    header: "Survey Type",
    cell: ({ row }) => (
      <span className="text-sm">{getLabelByValue(SURVEY_TYPE_OPTIONS, row.original.surveyType)}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "paymentInfo",
    header: "Payment",
    cell: ({ row }) => <PaymentIndicator paymentInfo={row.original.paymentInfo ?? null} />,
  },
  {
    accessorKey: "dueDate",
    header: "Due Date",
    cell: ({ row }) => {
      const { dueDate } = row.original;
      if (!dueDate) return <span className="text-muted-foreground">—</span>;
      const date = new Date(dueDate);
      const isOverdue = date < new Date();
      return (
        <span
          className={
            isOverdue
              ? "text-sm font-medium text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {date.toLocaleDateString()}
        </span>
      );
    },
  },
];

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  const filters = useMemo(
    () => (statusFilter !== "all" ? { status: statusFilter } : undefined),
    [statusFilter]
  );

  const { data: orders, loading, error, search, setSearch, page, setPage, limit, setLimit, total, refetch } =
    useDashboard<Order>("/api/orders", filters, { tableKey: "orders" });

  const { joinRoom, on, onReconnect } = useSocket();

  const refetchSummary = useCallback(() => {
    api
      .get<OrderSummary>("/api/orders/summary")
      .then((res) => setSummary(res.data))
      .catch(() => null);
  }, []);

  useEffect(() => {
    refetchSummary();
  }, [refetchSummary]);

  useEffect(() => {
    joinRoom("orders");
    const offCreated = on<Order>("order:created", () => { refetch(); refetchSummary(); });
    const offUpdated = on<Order>("order:updated", () => { refetch(); refetchSummary(); });
    const offDeleted = on<Order>("order:deleted", () => { refetch(); refetchSummary(); });
    const offReconnect = onReconnect(() => { refetch(); refetchSummary(); });
    return () => {
      offCreated();
      offUpdated();
      offDeleted();
      offReconnect();
    };
  }, [joinRoom, on, onReconnect, refetch, refetchSummary]);

  const draftCount =
    summary?.draft ?? orders.filter((o) => o.status === OrderStatus.DRAFT).length;
  const pendingPaymentCount =
    summary?.pending_payment ??
    orders.filter(
      (o) => o.status === OrderStatus.PENDING_PAYMENT || o.status === OrderStatus.PENDING_CONTRACT
    ).length;
  const researchQueuedCount =
    summary?.research_queued ?? orders.filter((o) => o.status === OrderStatus.RESEARCH_QUEUED).length;
  const researchCount =
    summary?.research_in_progress ??
    orders.filter((o) => o.status === OrderStatus.RESEARCH_IN_PROGRESS).length;
  const readyCount =
    summary?.ready_for_field ??
    orders.filter((o) => o.status === OrderStatus.READY_FOR_FIELD).length;
  const overdueCount = summary?.overdue ?? 0;

  const metricsLoading = loading && summary === null;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Orders</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {loading ? "Loading…" : `${total.toLocaleString()} total orders`}
          </p>
        </div>
        <button
          onClick={() => setOrderModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Order
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Summary metrics */}
      <MetricCardGroup>
        <MetricCard
          title="Draft"
          value={draftCount}
          icon={<ClipboardList className="h-5 w-5" />}
          href="/orders?status=draft"
          loading={metricsLoading}
        />
        <MetricCard
          title="Pending Payment"
          value={pendingPaymentCount}
          icon={<CreditCard className="h-5 w-5" />}
          href="/orders?status=pending_payment"
          loading={metricsLoading}
        />
        <MetricCard
          title="Research Queued"
          value={researchQueuedCount}
          icon={<DollarSign className="h-5 w-5" />}
          href="/orders?status=research_queued"
          loading={metricsLoading}
        />
        <MetricCard
          title="Research"
          value={researchCount}
          icon={<FlaskConical className="h-5 w-5" />}
          href="/orders?status=research_in_progress"
          loading={metricsLoading}
        />
        <MetricCard
          title="Ready for Field"
          value={readyCount}
          icon={<Truck className="h-5 w-5" />}
          href="/orders?status=ready_for_field"
          loading={metricsLoading}
        />
      </MetricCardGroup>

      {overdueCount > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MetricCard
            title="Overdue"
            value={overdueCount}
            icon={<AlertTriangle className="h-5 w-5" />}
            trend="down"
            trendLabel="needs attention"
            loading={metricsLoading}
          />
        </div>
      )}

      {/* Table */}
      <DataTable
        columns={COLUMNS}
        data={orders}
        loading={loading}
        searchPlaceholder="Search by client, address, or order #…"
        onSearch={setSearch}
        searchValue={search}
        filterSlot={
          <div className="w-[140px] sm:w-[200px]">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs sm:text-sm">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
        emptyMessage="No orders found."
        pagination={{ page, limit, total, onPageChange: setPage, onLimitChange: setLimit }}
      />

      <NewOrderModal
        open={orderModalOpen}
        onOpenChange={setOrderModalOpen}
        onSuccess={refetch}
      />
    </div>
  );
}
