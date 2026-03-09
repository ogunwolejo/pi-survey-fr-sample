"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { FileText, Clock, Send, CheckCircle, Plus, SlidersHorizontal } from "lucide-react";

import { QuoteRequestModal } from "@/src/components/quotes/QuoteRequestModal";
import { QuoteStatus } from "@/src/enums/quote-status";

import { useDashboard } from "@/src/hooks/useDashboard";
import { useSocket } from "@/src/hooks/useSocket";
import { DataTable } from "@/src/components/shared/DataTable";
import { MetricCard, MetricCardGroup } from "@/src/components/shared/MetricCard";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { api } from "@/src/lib/api-client";
import {
  getLabelByValue,
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
} from "@/src/components/shared/form-constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";

interface Quote {
  id: string;
  quoteNumber: string;
  status: string;
  client: { firstName: string; lastName: string; email: string };
  propertyAddressLine1: string | null;
  propertyAddressLine2?: string | null;
  propertyCity: string | null;
  propertyState: string | null;
  propertyZip: string | null;
  surveyType: string | null;
  propertyCounty: string | null;
  customerType: string | null;
  propertyType: string | null;
  price?: number | null;
  expiresAt?: string;
  createdAt: string;
}

interface QuoteSummary {
  new: number;
  pending_review: number;
  sent: number;
  accepted: number;
}


const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: QuoteStatus.DRAFT, label: "Draft" },
  { value: QuoteStatus.NEW, label: "New" },
  { value: QuoteStatus.PENDING_REVIEW, label: "Pending Review" },
  { value: QuoteStatus.SENT, label: "Sent" },
  { value: QuoteStatus.QUOTED, label: "Quoted" },
  { value: QuoteStatus.ACCEPTED, label: "Accepted" },
  { value: QuoteStatus.DECLINED, label: "Declined" },
  { value: QuoteStatus.EXPIRED, label: "Expired" },
];

const COLUMNS: ColumnDef<Quote>[] = [
  {
    accessorKey: "quoteNumber",
    header: "Quote #",
    cell: ({ row }) => (
      <Link
        href={`/quotes/${row.original.id}`}
        className="font-mono text-primary hover:underline font-medium"
      >
        {row.original.quoteNumber}
      </Link>
    ),
  },
  {
    accessorKey: "client",
    header: "Client",
    cell: ({ row }) => {
      const c = row.original.client;
      const fullName = c ? `${c.firstName} ${c.lastName}`.trim() : null;
      return (
        <div>
          <div className="font-medium text-foreground leading-tight">
            {fullName || "—"}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {c?.email}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "propertyType",
    header: "Property Type",
    cell: ({ row }) => (
      <span className="text-sm">{getLabelByValue(PROPERTY_TYPE_OPTIONS, row.original.propertyType)}</span>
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
    accessorKey: "propertyCounty",
    header: "County",
    cell: ({ row }) => (
      <span className="text-sm">{getLabelByValue(COUNTY_OPTIONS, row.original.propertyCounty)}</span>
    ),
  },
  {
    accessorKey: "customerType",
    header: "Customer Type",
    cell: ({ row }) => (
      <span className="text-sm">{getLabelByValue(QUOTE_CUSTOMER_TYPE_OPTIONS, row.original.customerType)}</span>
    ),
  },
  {
    accessorKey: "price",
    header: "Price",
    cell: ({ row }) => (
      <span className="font-medium tabular-nums">
        {row.original.price && Number(row.original.price) > 0
          ? `$${Number(row.original.price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
          : "—"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "expiresAt",
    header: "Expiry",
    cell: ({ row }) =>
      row.original.expiresAt ? (
        <span className="text-sm text-muted-foreground">
          {new Date(row.original.expiresAt).toLocaleDateString()}
        </span>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {new Date(row.original.createdAt).toLocaleDateString()}
      </span>
    ),
  },
];

interface QuoteFiltersButtonProps {
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  countyFilter: string;
  setCountyFilter: (v: string) => void;
  customerTypeFilter: string;
  setCustomerTypeFilter: (v: string) => void;
  propertyTypeFilter: string;
  setPropertyTypeFilter: (v: string) => void;
  onClear: () => void;
  onPageReset: () => void;
}

function QuoteFiltersButton({
  statusFilter,
  setStatusFilter,
  countyFilter,
  setCountyFilter,
  customerTypeFilter,
  setCustomerTypeFilter,
  propertyTypeFilter,
  setPropertyTypeFilter,
  onClear,
  onPageReset,
}: QuoteFiltersButtonProps) {
  const [open, setOpen] = useState(false);

  const [pendingStatus, setPendingStatus] = useState(statusFilter);
  const [pendingCounty, setPendingCounty] = useState(countyFilter);
  const [pendingCustomerType, setPendingCustomerType] = useState(customerTypeFilter);
  const [pendingPropertyType, setPendingPropertyType] = useState(propertyTypeFilter);

  useEffect(() => {
    if (open) {
      setPendingStatus(statusFilter);
      setPendingCounty(countyFilter);
      setPendingCustomerType(customerTypeFilter);
      setPendingPropertyType(propertyTypeFilter);
    }
  }, [open, statusFilter, countyFilter, customerTypeFilter, propertyTypeFilter]);

  const activeCount = [
    statusFilter !== "all",
    countyFilter !== "all",
    customerTypeFilter !== "all",
    propertyTypeFilter !== "all",
  ].filter(Boolean).length;

  const pendingHasChanges =
    pendingStatus !== statusFilter ||
    pendingCounty !== countyFilter ||
    pendingCustomerType !== customerTypeFilter ||
    pendingPropertyType !== propertyTypeFilter;

  const pendingActiveCount = [
    pendingStatus !== "all",
    pendingCounty !== "all",
    pendingCustomerType !== "all",
    pendingPropertyType !== "all",
  ].filter(Boolean).length;

  const handleApply = () => {
    setStatusFilter(pendingStatus);
    setCountyFilter(pendingCounty);
    setCustomerTypeFilter(pendingCustomerType);
    setPropertyTypeFilter(pendingPropertyType);
    onPageReset();
    setOpen(false);
  };

  const handleClear = () => {
    setPendingStatus("all");
    setPendingCounty("all");
    setPendingCustomerType("all");
    setPendingPropertyType("all");
  };

  const handleClearAndApply = () => {
    onClear();
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Open filters"
        className={[
          "inline-flex items-center gap-2 h-9 px-3 rounded-lg border text-sm font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          activeCount > 0
            ? "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10"
            : "border-input bg-background text-foreground hover:bg-muted",
        ].join(" ")}
      >
        <SlidersHorizontal className="h-4 w-4 shrink-0" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="inline-flex items-center justify-center h-4 min-w-[1rem] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold leading-none tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] w-72 bg-background border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="text-sm font-semibold text-foreground">Filters</span>
            {activeCount > 0 && (
              <button
                onClick={handleClearAndApply}
                className="text-xs text-primary hover:text-primary/75 font-medium transition-colors"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Status
              </p>
              <Select value={pendingStatus} onValueChange={setPendingStatus}>
                <SelectTrigger className="h-8 text-sm w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                County
              </p>
              <Select value={pendingCounty} onValueChange={setPendingCounty}>
                <SelectTrigger className="h-8 text-sm w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Counties</SelectItem>
                  {COUNTY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Customer Type
              </p>
              <Select value={pendingCustomerType} onValueChange={setPendingCustomerType}>
                <SelectTrigger className="h-8 text-sm w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customer Types</SelectItem>
                  {QUOTE_CUSTOMER_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Property Type
              </p>
              <Select value={pendingPropertyType} onValueChange={setPendingPropertyType}>
                <SelectTrigger className="h-8 text-sm w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Property Types</SelectItem>
                  {PROPERTY_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2 px-4 py-3 border-t border-border bg-muted/30">
            <button
              onClick={() => setOpen(false)}
              className="h-8 px-3 rounded-md border border-input bg-background text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              Close
            </button>
            <button
              onClick={handleClear}
              disabled={pendingActiveCount === 0}
              className="flex-1 h-8 px-3 rounded-md border border-input bg-background text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Clear
            </button>
            <button
              onClick={handleApply}
              disabled={!pendingHasChanges}
              className="flex-1 h-8 px-3 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuotesPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [countyFilter, setCountyFilter] = useState("all");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("all");
  const [propertyTypeFilter, setPropertyTypeFilter] = useState("all");
  const [summary, setSummary] = useState<QuoteSummary | null>(null);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const filters = useMemo(() => {
    const f: Record<string, string> = {};
    if (statusFilter !== "all") f.status = statusFilter;
    if (countyFilter !== "all") f.county = countyFilter;
    if (customerTypeFilter !== "all") f.customer_type = customerTypeFilter;
    if (propertyTypeFilter !== "all") f.property_type = propertyTypeFilter;
    return Object.keys(f).length > 0 ? f : undefined;
  }, [statusFilter, countyFilter, customerTypeFilter, propertyTypeFilter]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    countyFilter !== "all" ||
    customerTypeFilter !== "all" ||
    propertyTypeFilter !== "all";

  const { data: quotes, loading, error, search, setSearch, page, setPage, limit, setLimit, total, refetch } =
    useDashboard<Quote>("/api/quotes", filters, { tableKey: "quotes" });

  const clearAllFilters = useCallback(() => {
    setStatusFilter("all");
    setCountyFilter("all");
    setCustomerTypeFilter("all");
    setPropertyTypeFilter("all");
    setPage(1);
  }, [setPage]);

  const { joinRoom, on, onReconnect } = useSocket();

  const refetchSummary = useCallback(() => {
    api
      .get<QuoteSummary>("/api/quotes/summary")
      .then((res) => setSummary(res.data))
      .catch(() => null);
  }, []);

  useEffect(() => {
    refetchSummary();
  }, [refetchSummary]);

  // Real-time updates
  useEffect(() => {
    joinRoom("quotes");
    const offCreated = on<Quote>("quote:created", () => { refetch(); refetchSummary(); });
    const offUpdated = on<Quote>("quote:updated", () => { refetch(); refetchSummary(); });
    const offDeleted = on<Quote>("quote:deleted", () => { refetch(); refetchSummary(); });
    const offReconnect = onReconnect(() => { refetch(); refetchSummary(); });
    return () => {
      offCreated();
      offUpdated();
      offDeleted();
      offReconnect();
    };
  }, [joinRoom, on, onReconnect, refetch, refetchSummary]);

  const newCount = summary?.new ?? quotes.filter((q) => q.status === QuoteStatus.NEW).length;
  const pendingCount = summary?.pending_review ?? quotes.filter((q) => q.status === QuoteStatus.PENDING_REVIEW).length;
  const sentCount = summary?.sent ?? quotes.filter((q) => q.status === QuoteStatus.SENT).length;
  const acceptedCount = summary?.accepted ?? quotes.filter((q) => q.status === QuoteStatus.ACCEPTED).length;

  const metricsLoading = loading && summary === null;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Quotes</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {loading ? "Loading…" : `${total.toLocaleString()} total quotes`}
          </p>
        </div>
        <button
          onClick={() => setQuoteModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          New Request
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
          title="New"
          value={newCount}
          icon={<FileText className="h-5 w-5" />}
          href="/quotes?status=new"
          loading={metricsLoading}
        />
        <MetricCard
          title="Pending Review"
          value={pendingCount}
          icon={<Clock className="h-5 w-5" />}
          href="/quotes?status=pending_review"
          loading={metricsLoading}
        />
        <MetricCard
          title="Sent to Client"
          value={sentCount}
          icon={<Send className="h-5 w-5" />}
          href="/quotes?status=sent"
          loading={metricsLoading}
        />
        <MetricCard
          title="Accepted This Month"
          value={acceptedCount}
          icon={<CheckCircle className="h-5 w-5" />}
          href="/quotes?status=accepted"
          loading={metricsLoading}
        />
      </MetricCardGroup>

      {/* Table */}
      <DataTable
        columns={COLUMNS}
        data={quotes}
        loading={loading}
        searchPlaceholder="Search by client, property, or quote #…"
        onSearch={setSearch}
        searchValue={search}
        filterSlot={
          <QuoteFiltersButton
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            countyFilter={countyFilter}
            setCountyFilter={setCountyFilter}
            customerTypeFilter={customerTypeFilter}
            setCustomerTypeFilter={setCustomerTypeFilter}
            propertyTypeFilter={propertyTypeFilter}
            setPropertyTypeFilter={setPropertyTypeFilter}
            onClear={clearAllFilters}
            onPageReset={() => setPage(1)}
          />
        }
        emptyMessage={
          hasActiveFilters
            ? "No quotes match the selected filters."
            : "No quotes found."
        }
        emptyAction={
          hasActiveFilters
            ? { label: "Clear filters", onClick: clearAllFilters }
            : { label: "New quote request →", onClick: () => setQuoteModalOpen(true) }
        }
        pagination={{ page, limit, total, onPageChange: setPage, onLimitChange: setLimit }}
      />

      <QuoteRequestModal
        open={quoteModalOpen}
        onOpenChange={setQuoteModalOpen}
        onSuccess={refetch}
      />
    </div>
  );
}
