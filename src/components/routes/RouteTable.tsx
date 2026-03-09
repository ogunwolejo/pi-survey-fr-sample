"use client";

import { useEffect, useMemo } from "react";
import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { MapPin, Send, CheckCircle2, XCircle } from "lucide-react";

import { useDashboard } from "@/src/hooks/useDashboard";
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

interface RouteRow {
  id: string;
  routeDate: string;
  status: string;
  totalDriveTimeMinutes: number | null;
  totalDistanceMeters: number | null;
  crew: { id: string; name: string; crewNumber: number } | null;
  _count: { routeJobs: number };
  routeJobs: Array<{
    id: string;
    job: {
      id: string;
      jobNumber: string;
      order: { propertyAddressLine1: string; propertyCity: string } | null;
    };
  }>;
}

interface StatusCounts {
  draft: number;
  published: number;
  completed: number;
  cancelled: number;
}

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDistance(meters: number | null): string {
  if (meters == null) return "—";
  const miles = meters / 1609.34;
  return `${miles.toFixed(1)} mi`;
}

function formatDriveTime(minutes: number | null): string {
  if (minutes == null) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

const COLUMNS: ColumnDef<RouteRow>[] = [
  {
    accessorKey: "routeDate",
    header: "Date",
    cell: ({ row }) => (
      <Link
        href={`/routes/${row.original.id}`}
        className="font-medium text-primary hover:underline text-sm"
      >
        {formatDate(row.original.routeDate)}
      </Link>
    ),
  },
  {
    accessorKey: "crew",
    header: "Crew",
    cell: ({ row }) =>
      row.original.crew ? (
        <span className="text-sm font-medium">
          Crew {row.original.crew.crewNumber} — {row.original.crew.name}
        </span>
      ) : (
        <span className="text-muted-foreground text-sm italic">No crew</span>
      ),
  },
  {
    accessorKey: "jobs",
    header: "Jobs",
    cell: ({ row }) => (
      <span className="text-sm tabular-nums text-muted-foreground">
        {row.original._count.routeJobs}
      </span>
    ),
  },
  {
    accessorKey: "totalDriveTimeMinutes",
    header: "Drive Time",
    cell: ({ row }) => (
      <span className="text-sm tabular-nums text-muted-foreground">
        {formatDriveTime(row.original.totalDriveTimeMinutes)}
      </span>
    ),
  },
  {
    accessorKey: "totalDistanceMeters",
    header: "Distance",
    cell: ({ row }) => (
      <span className="text-sm tabular-nums text-muted-foreground">
        {formatDistance(row.original.totalDistanceMeters)}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
];

interface RouteTableProps {
  onViewRoute: (routeId: string) => void;
}

export function RouteTable({ onViewRoute }: RouteTableProps) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [statusCounts, setStatusCounts] = useState<StatusCounts | null>(null);

  const filters = useMemo(
    () => (statusFilter !== "all" ? { status: statusFilter } : undefined),
    [statusFilter]
  );

  const {
    data: routes,
    loading,
    error,
    search,
    setSearch,
    page,
    setPage,
    limit,
    setLimit,
    total,
    refetch: _refetch,
  } = useDashboard<RouteRow>("/api/routes", filters, { tableKey: "routes" });

  useEffect(() => {
    async function fetchCounts() {
      try {
        const statuses = ["draft", "published", "completed", "cancelled"];
        const results = await Promise.all(
          statuses.map((s) =>
            api
              .get<RouteRow[]>(api.buildUrl("/api/routes", { status: s, limit: 1 }))
              .then((r) => ({ status: s, count: r.meta?.total ?? 0 }))
              .catch(() => ({ status: s, count: 0 }))
          )
        );
        const counts = Object.fromEntries(
          results.map((r) => [r.status, r.count])
        ) as Record<string, number>;
        setStatusCounts({
          draft: counts["draft"] ?? 0,
          published: counts["published"] ?? 0,
          completed: counts["completed"] ?? 0,
          cancelled: counts["cancelled"] ?? 0,
        });
      } catch {
        // fallback to page-level counts
      }
    }
    void fetchCounts();
  }, []);

  const metricsLoading = loading && statusCounts === null;

  const draftCount =
    statusCounts?.draft ??
    routes.filter((r) => r.status === "draft").length;
  const publishedCount =
    statusCounts?.published ??
    routes.filter((r) => r.status === "published").length;
  const completedCount =
    statusCounts?.completed ??
    routes.filter((r) => r.status === "completed").length;
  const cancelledCount =
    statusCounts?.cancelled ??
    routes.filter((r) => r.status === "cancelled").length;

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <MetricCardGroup>
        <MetricCard
          title="Draft"
          value={draftCount}
          icon={<MapPin className="h-5 w-5" />}
          loading={metricsLoading}
        />
        <MetricCard
          title="Published"
          value={publishedCount}
          icon={<Send className="h-5 w-5" />}
          loading={metricsLoading}
        />
        <MetricCard
          title="Completed"
          value={completedCount}
          icon={<CheckCircle2 className="h-5 w-5" />}
          loading={metricsLoading}
          trend={completedCount > 0 ? "up" : "neutral"}
        />
        <MetricCard
          title="Cancelled"
          value={cancelledCount}
          icon={<XCircle className="h-5 w-5" />}
          loading={metricsLoading}
        />
      </MetricCardGroup>

      <DataTable
        columns={COLUMNS}
        data={routes}
        loading={loading}
        searchPlaceholder="Search by crew or date…"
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
        emptyMessage="No routes found."
        pagination={{
          page,
          limit,
          total,
          onPageChange: setPage,
          onLimitChange: setLimit,
        }}
      />
    </div>
  );
}
