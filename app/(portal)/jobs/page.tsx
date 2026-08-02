"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ClipboardList,
  UserCheck,
  Loader,
  CheckSquare,
  PenLine,
  CheckCircle2,
} from "lucide-react";

import { useDashboard } from "@/src/hooks/useDashboard";
import { JobStatus } from "@/src/enums/job-status";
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

interface JobOrder {
  orderNumber: string;
  dropDeadDate: string | null;
  dueDate?: string;
  propertyAddressLine1?: string;
  propertyCity?: string;
  propertyState?: string;
}

interface Job {
  id: string;
  jobNumber: string;
  status: string;
  team: string;
  fieldDate: string | null;
  stakingRequired: boolean;
  internalDueDate: string | null;
  assignedCrew: { id: string; name: string } | null;
  order: JobOrder | null;
}

interface StatusCounts {
  unassigned: number;
  assigned: number;
  in_progress: number;
  field_complete: number;
  drafting_pls: number;
  ready_for_delivery: number;
  complete: number;
}


const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: JobStatus.UNASSIGNED, label: "Unassigned" },
  { value: JobStatus.ASSIGNED, label: "Assigned" },
  { value: JobStatus.IN_PROGRESS, label: "In Progress" },
  { value: JobStatus.FIELD_COMPLETE, label: "Field Complete" },
  { value: JobStatus.DRAFTING, label: "Drafting" },
  { value: JobStatus.PLS_REVIEW, label: "PLS Review" },
  { value: JobStatus.COMPLETE, label: "Complete" },
];

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const COLUMNS: ColumnDef<Job>[] = [
  {
    accessorKey: "jobNumber",
    header: "Job #",
    cell: ({ row }) => (
      <Link
        href={`/jobs/${row.original.id}`}
        className="font-mono text-primary hover:underline font-semibold text-sm"
      >
        {row.original.jobNumber}
      </Link>
    ),
  },
  {
    accessorKey: "orderNumber",
    header: "Order #",
    cell: ({ row }) => (
      <span className="font-mono text-muted-foreground text-sm">
        {row.original.order?.orderNumber ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "property",
    header: "Property",
    cell: ({ row }) => {
      const o = row.original.order;
      if (!o?.propertyAddressLine1) return <span className="text-muted-foreground">—</span>;
      return (
        <span className="text-sm text-muted-foreground">
          {o.propertyAddressLine1}, {o.propertyCity}
        </span>
      );
    },
  },
  {
    accessorKey: "crew",
    header: "Crew",
    cell: ({ row }) =>
      row.original.assignedCrew ? (
        <span className="text-sm font-medium">{row.original.assignedCrew.name}</span>
      ) : (
        <span className="text-muted-foreground text-sm italic">Unassigned</span>
      ),
  },
  {
    accessorKey: "fieldDate",
    header: "Field Date",
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {formatDate(row.original.fieldDate)}
      </span>
    ),
  },
  {
    accessorKey: "dueDate",
    header: "Due Date",
    cell: ({ row }) => {
      const raw = row.original.internalDueDate;
      if (!raw) return <span className="text-muted-foreground">—</span>;
      const date = new Date(raw);
      const isPast = date < new Date();
      return (
        <span
          className={
            isPast
              ? "text-sm font-medium text-destructive"
              : "text-sm text-muted-foreground"
          }
        >
          {formatDate(raw)}
        </span>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <div className="flex items-center gap-1.5">
        <StatusBadge status={row.original.status} />
        {row.original.stakingRequired && (
          <span className="text-[10px] font-bold tracking-wide text-orange-600 bg-orange-50 border border-orange-200 px-1.5 py-0.5 rounded dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800">
            STAKING
          </span>
        )}
      </div>
    ),
  },
];

export default function JobsPage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [statusCounts, setStatusCounts] = useState<StatusCounts | null>(null);

  const filters = useMemo(
    () => (statusFilter !== "all" ? { status: statusFilter } : undefined),
    [statusFilter]
  );

  const { data: jobs, loading, error, search, setSearch, page, setPage, limit, setLimit, total, refetch } =
    useDashboard<Job>("/api/jobs", filters, { tableKey: "jobs" });

  const { joinRoom, on } = useSocket();

  const fetchStatusCounts = useCallback(async () => {
    try {
      const statuses = [JobStatus.UNASSIGNED, JobStatus.ASSIGNED, JobStatus.IN_PROGRESS, JobStatus.FIELD_COMPLETE, JobStatus.DRAFTING, JobStatus.PLS_REVIEW, JobStatus.AWAITING_CORRECTIONS, JobStatus.READY_FOR_DELIVERY, JobStatus.COMPLETE];
      const results = await Promise.all(
        statuses.map((s) =>
          api
            .get<Job[]>(api.buildUrl("/api/jobs", { status: s, limit: 1 }))
            .then((r) => ({ status: s, count: r.meta?.total ?? 0 }))
            .catch(() => ({ status: s, count: 0 }))
        )
      );
      const counts = Object.fromEntries(results.map((r) => [r.status, r.count])) as Record<string, number>;
      setStatusCounts({
        unassigned: counts[JobStatus.UNASSIGNED] ?? 0,
        assigned: counts[JobStatus.ASSIGNED] ?? 0,
        in_progress: counts[JobStatus.IN_PROGRESS] ?? 0,
        field_complete: counts[JobStatus.FIELD_COMPLETE] ?? 0,
        drafting_pls: (counts[JobStatus.DRAFTING] ?? 0) + (counts[JobStatus.PLS_REVIEW] ?? 0) + (counts[JobStatus.AWAITING_CORRECTIONS] ?? 0),
        ready_for_delivery: counts[JobStatus.READY_FOR_DELIVERY] ?? 0,
        complete: counts[JobStatus.COMPLETE] ?? 0,
      });
    } catch {
      // silently fail — derived counts from page data used as fallback
    }
  }, []);

  useEffect(() => {
    void fetchStatusCounts();
  }, [fetchStatusCounts]);

  useEffect(() => {
    joinRoom("dashboard:jobs");
    const offUpdated = on<{ jobId: string }>("job:updated", () => {
      refetch();
      void fetchStatusCounts();
    });
    const offAssigned = on<{ jobId: string }>("job:assigned", () => {
      refetch();
      void fetchStatusCounts();
    });
    const offStaking = on<{ jobId: string }>("staking:requested", () => refetch());
    return () => {
      offUpdated();
      offAssigned();
      offStaking();
    };
  }, [joinRoom, on, refetch, fetchStatusCounts]);

  const metricsLoading = loading && statusCounts === null;

  const unassignedCount = statusCounts?.unassigned ?? jobs.filter((j) => j.status === JobStatus.UNASSIGNED).length;
  const assignedCount = statusCounts?.assigned ?? jobs.filter((j) => j.status === JobStatus.ASSIGNED).length;
  const inProgressCount = statusCounts?.in_progress ?? jobs.filter((j) => j.status === JobStatus.IN_PROGRESS).length;
  const fieldCompleteCount = statusCounts?.field_complete ?? jobs.filter((j) => j.status === JobStatus.FIELD_COMPLETE).length;
  const draftingPlsCount = statusCounts?.drafting_pls ?? jobs.filter((j) => j.status === JobStatus.DRAFTING || j.status === JobStatus.PLS_REVIEW || j.status === JobStatus.AWAITING_CORRECTIONS).length;
  const readyForDeliveryCount = statusCounts?.ready_for_delivery ?? jobs.filter((j) => j.status === JobStatus.READY_FOR_DELIVERY).length;
  const completeCount = statusCounts?.complete ?? jobs.filter((j) => j.status === JobStatus.COMPLETE).length;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Jobs</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {loading ? "Loading…" : `${total.toLocaleString()} total jobs`}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Summary metrics */}
      <MetricCardGroup>
        <MetricCard
          title="Unassigned"
          value={unassignedCount}
          icon={<ClipboardList className="h-5 w-5" />}
          href="/jobs?status=unassigned"
          loading={metricsLoading}
          trend={unassignedCount > 5 ? "down" : "neutral"}
          trendLabel={unassignedCount > 5 ? "needs attention" : undefined}
        />
        <MetricCard
          title="Assigned"
          value={assignedCount}
          icon={<UserCheck className="h-5 w-5" />}
          href="/jobs?status=assigned"
          loading={metricsLoading}
        />
        <MetricCard
          title="In Progress"
          value={inProgressCount}
          icon={<Loader className="h-5 w-5" />}
          href="/jobs?status=in_progress"
          loading={metricsLoading}
        />
        <MetricCard
          title="Field Complete"
          value={fieldCompleteCount}
          icon={<CheckSquare className="h-5 w-5" />}
          href="/jobs?status=field_complete"
          loading={metricsLoading}
        />
      </MetricCardGroup>

      {/* Secondary row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <MetricCard
          title="Drafting / PLS Review"
          value={draftingPlsCount}
          icon={<PenLine className="h-5 w-5" />}
          href="/jobs?status=drafting"
          loading={metricsLoading}
        />
        <MetricCard
          title="Ready for Delivery"
          value={readyForDeliveryCount}
          icon={<CheckSquare className="h-5 w-5" />}
          href="/jobs?status=ready_for_delivery"
          loading={metricsLoading}
        />
        <MetricCard
          title="Complete"
          value={completeCount}
          icon={<CheckCircle2 className="h-5 w-5" />}
          href="/jobs?status=complete"
          loading={metricsLoading}
          trend={completeCount > 0 ? "up" : "neutral"}
        />
      </div>

      {/* Table */}
      <DataTable
        columns={COLUMNS}
        data={jobs}
        loading={loading}
        searchPlaceholder="Search by job #, order #, or crew…"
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
        emptyMessage="No jobs found."
        pagination={{ page, limit, total, onPageChange: setPage, onLimitChange: setLimit }}
      />
    </div>
  );
}
