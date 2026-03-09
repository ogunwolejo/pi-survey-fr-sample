"use client";

import { Suspense, useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  ArrowLeft,
  MapPin,
  Activity,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiClientError } from "@/src/lib/api-client";
import { useRouteBuilder } from "@/src/hooks/useRouteBuilder";
import { RouteCalendar } from "@/src/components/routes/RouteCalendar";
import { CrewSelector } from "@/src/components/routes/CrewSelector";
import { RouteJobPool } from "@/src/components/routes/RouteJobPool";
import { RouteBuilder } from "@/src/components/routes/RouteBuilder";
import { RouteTable } from "@/src/components/routes/RouteTable";
import { RouteMap } from "@/src/components/routes/RouteMap";
import { CapacityProjection } from "@/src/components/dashboard/CapacityProjection";
import { MetricsCharts } from "@/src/components/dashboard/MetricsCharts";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";

type ListTab = "routes" | "capacity" | "metrics";

export default function RoutePlanningPage() {
  return (
    <Suspense>
      <RoutePlanningContent />
    </Suspense>
  );
}

// ─── Capacity Panel ──────────────────────────────────────────────────────────

interface CrewCapacity {
  id: string;
  name: string;
  crewNumber: number;
  availableSlots: number;
  scheduledJobs: number;
  maxCapacity: number;
  utilizationPct: number;
  overloaded: boolean;
  date: string;
}

interface CapacityData {
  date: string;
  crews: CrewCapacity[];
  unassignedJobCount: number;
}

function CapacityPanel() {
  const [data, setData] = useState<CapacityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<CapacityData>(
        `/api/dashboard/capacity?date=${date}`
      );
      setData(res.data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="text-sm border border-border rounded-md px-2 py-1.5 bg-background"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => void fetchData()}
          disabled={loading}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <CapacityProjection
          crews={data?.crews ?? []}
          unassignedJobCount={data?.unassignedJobCount}
        />
      )}
    </div>
  );
}

// ─── Metrics Panel ───────────────────────────────────────────────────────────

interface TurnaroundMetrics {
  avgDaysFieldToDelivery: number;
  avgDaysDraftingQueue: number;
  avgDaysPLSReview: number;
  plsRevisionRate: number;
  completedJobCount: number;
  highPriorityOnTimeRate: number;
}

interface MetricsData {
  period: string;
  turnaround: TurnaroundMetrics;
  byJobType: { jobType: string; avgDays: number; count: number }[];
  flagStats: {
    totalRaised: number;
    avgResolutionHours: number;
    openCount: number;
  };
}

function MetricsPanel() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const periodMap: Record<string, string> = {
        "7d": "week",
        "30d": "month",
        "90d": "quarter",
      };
      const res = await api.get<MetricsData>(
        `/api/dashboard/metrics?period=${periodMap[period] ?? "month"}`
      );
      setData(res.data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Select
          value={period}
          onValueChange={(v) => setPeriod(v as typeof period)}
        >
          <SelectTrigger className="w-28 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void fetchData()}
          disabled={loading}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : data ? (
        <MetricsCharts
          turnaround={data.turnaround}
          byJobType={data.byJobType}
          flagStats={data.flagStats}
        />
      ) : (
        <div className="text-center py-12 border border-dashed rounded-lg">
          <BarChart3 className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm text-muted-foreground">
            No metrics data available
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Tab Button ──────────────────────────────────────────────────────────────

function TabButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground hover:bg-muted"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

// ─── Main Content ────────────────────────────────────────────────────────────

function RoutePlanningContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialJobId = searchParams.get("jobId");
  const editRouteId = searchParams.get("editRouteId");

  const builder = useRouteBuilder(initialJobId, editRouteId);
  const [activeTab, setActiveTab] = useState<ListTab>("routes");

  async function handleSaveRoute() {
    try {
      const routeId = await builder.saveRoute();
      if (builder.isEditing) {
        toast.success("Route updated successfully");
      }
      router.push(`/routes/${routeId}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        const conflicts = (err.details as Array<{ jobId: string }>) ?? [];
        toast.error(builder.isEditing ? "Route Update Failed" : "Route Creation Failed", {
          description: `${conflicts.length} job(s) are already on an active route. Remove conflicting jobs and try again.`,
          duration: 8000,
        });
      } else {
        toast.error(builder.isEditing ? "Failed to update route" : "Failed to create route");
      }
    }
  }

  if (builder.view === "table") {
    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              Routes
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              Manage crew field routes, capacity &amp; performance
            </p>
          </div>
          <Button onClick={() => builder.setView("builder")}>
            <Plus className="h-4 w-4 mr-2" />
            New Route
          </Button>
        </div>

        {/* Tab bar */}
        <div className="flex items-center gap-1 p-1 bg-muted/50 rounded-lg w-fit">
          <TabButton
            active={activeTab === "routes"}
            icon={MapPin}
            label="Routes"
            onClick={() => setActiveTab("routes")}
          />
          <TabButton
            active={activeTab === "capacity"}
            icon={Activity}
            label="Capacity"
            onClick={() => setActiveTab("capacity")}
          />
          <TabButton
            active={activeTab === "metrics"}
            icon={BarChart3}
            label="Metrics"
            onClick={() => setActiveTab("metrics")}
          />
        </div>

        {/* Tab content */}
        {activeTab === "routes" && (
          <RouteTable
            onViewRoute={(routeId) => router.push(`/routes/${routeId}`)}
          />
        )}
        {activeTab === "capacity" && <CapacityPanel />}
        {activeTab === "metrics" && <MetricsPanel />}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (builder.isEditing && builder.editingRouteId) {
                router.push(`/routes/${builder.editingRouteId}`);
              } else {
                builder.resetBuilder();
                builder.setView("table");
              }
            }}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {builder.isEditing ? "Edit Route" : "Route Builder"}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {builder.selectedDate
                ? `${builder.selectedJobs.length} jobs selected for ${builder.selectedDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`
                : "Select a crew and date to begin"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!builder.isEditing && (
            <CrewSelector
              crews={builder.crews}
              selectedCrewId={builder.selectedCrewId}
              loading={builder.loadingCrews}
              onSelect={builder.setSelectedCrewId}
            />
          )}
          <Button
            onClick={() => void handleSaveRoute()}
            disabled={builder.selectedJobs.length === 0}
          >
            {builder.isEditing
              ? `Update Route (${builder.selectedJobs.length})`
              : `Assign Route (${builder.selectedJobs.length})`}
          </Button>
        </div>
      </div>

      {/* Content */}
      {!builder.selectedCrewId ? (
        <div className="flex-1 flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <p className="text-sm font-medium">No crew selected</p>
            <p className="text-xs mt-1">
              Select a crew above to view available jobs
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row flex-1 gap-4 min-h-0">
          {/* Left: Calendar */}
          <div className="w-full lg:w-72 shrink-0 border rounded-lg p-3 overflow-y-auto">
            <RouteCalendar
              calendarCounts={builder.calendarCounts}
              selectedDate={builder.selectedDate}
              month={builder.calendarMonth}
              loading={builder.loadingCounts}
              onDateSelect={builder.setSelectedDate}
              onMonthChange={builder.setCalendarMonth}
            />
          </div>

          {/* Center: Job Pool */}
          <div className="w-full md:w-80 shrink-0 flex flex-col min-h-0 border rounded-lg">
            <div className="px-3 py-2 border-b">
              <h2 className="text-sm font-semibold">
                Available Jobs
                {!builder.loadingJobs && builder.selectedDate && (
                  <span className="ml-1 text-muted-foreground font-normal">
                    ({builder.sortedAvailableJobs.length})
                  </span>
                )}
              </h2>
            </div>
            <div className="flex-1 overflow-hidden p-2">
              {!builder.selectedDate ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-xs text-center">
                  Select a date on the calendar
                </div>
              ) : (
                <RouteJobPool
                  jobs={builder.sortedAvailableJobs}
                  loading={builder.loadingJobs}
                  selectedJobIds={builder.selectedJobIds}
                  distanceMap={builder.distanceMap}
                  loadingDistances={builder.loadingDistances}
                  initialJobId={builder.initialJobData?.id}
                  onSelectJob={builder.selectJob}
                />
              )}
            </div>
          </div>

          {/* Right: Route Builder + Map */}
          <div className="flex-1 min-h-0 flex flex-col gap-3">
            {/* Route Builder */}
            <div className="h-64 shrink-0 border rounded-lg flex flex-col">
              <div className="px-3 py-2 border-b">
                <h2 className="text-sm font-semibold">
                  Route
                  {builder.selectedJobs.length > 0 && (
                    <span className="ml-1 text-muted-foreground font-normal">
                      ({builder.selectedJobs.length} jobs)
                    </span>
                  )}
                </h2>
              </div>
              <div className="flex-1 overflow-hidden p-2">
                <RouteBuilder
                  jobs={builder.selectedJobs}
                  onRemove={builder.removeJob}
                  onReorder={builder.reorderJobs}
                />
              </div>
            </div>

            {/* Map */}
            <div className="flex-1 min-h-0 border rounded-lg overflow-hidden">
              {builder.selectedJobs.length > 0 ||
              builder.sortedAvailableJobs.length > 0 ? (
                <RouteMap
                  jobs={[
                    ...builder.sortedAvailableJobs,
                    ...builder.selectedJobs,
                  ]}
                  selectedJobIds={builder.selectedJobIds}
                  onToggleJob={builder.selectJob}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  {builder.loadingJobs ? (
                    <Skeleton className="h-full w-full" />
                  ) : (
                    "Jobs will appear on the map when available"
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
