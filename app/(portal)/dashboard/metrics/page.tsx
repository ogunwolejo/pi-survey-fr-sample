"use client";

import { useState, useEffect, useCallback } from "react";
import { RefreshCw, BarChart2, Clock, AlertTriangle, CheckSquare } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Skeleton } from "@/src/components/ui/skeleton";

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
  byJobType: {
    jobType: string;
    avgDays: number;
    count: number;
  }[];
  flagStats: {
    totalRaised: number;
    avgResolutionHours: number;
    openCount: number;
  };
}

export default function MetricsPage() {
  const [data, setData] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"7d" | "30d" | "90d">("30d");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const periodMap: Record<string, string> = { "7d": "week", "30d": "month", "90d": "quarter" };
      const res = await api.get<MetricsData>(`/api/dashboard/metrics?period=${periodMap[period] ?? "month"}`);
      setData(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const fmt = (n: number | null | undefined, unit = "d") =>
    n != null ? `${n.toFixed(1)}${unit}` : "—";

  const StatCard = ({ icon: Icon, label, value, sub }: {
    icon: React.ElementType;
    label: string;
    value: string;
    sub?: string;
  }) => (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
        <div className="p-1.5 bg-muted rounded-lg">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      </div>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quality &amp; Turnaround Metrics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Performance insights across the pipeline</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
            <SelectTrigger className="w-28 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => void fetchData()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-7 w-7 rounded-lg" />
                </div>
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>
          <div className="bg-card border border-border rounded-xl p-4 space-y-3">
            <Skeleton className="h-4 w-40" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="flex-1 h-2 rounded-full" />
                <Skeleton className="h-3 w-10" />
              </div>
            ))}
          </div>
        </div>
      ) : !data ? (
        <div className="text-center py-16 border border-dashed rounded-lg">
          <BarChart2 className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm text-muted-foreground">No metrics data available</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Clock}
              label="Avg Field → Delivery"
              value={fmt(data.turnaround.avgDaysFieldToDelivery)}
              sub={`${data.turnaround.completedJobCount} jobs completed`}
            />
            <StatCard
              icon={BarChart2}
              label="Avg Drafting Queue"
              value={fmt(data.turnaround.avgDaysDraftingQueue)}
              sub="Days in drafting"
            />
            <StatCard
              icon={CheckSquare}
              label="PLS Revision Rate"
              value={`${data.turnaround.plsRevisionRate.toFixed(0)}%`}
              sub="Jobs needing corrections"
            />
            <StatCard
              icon={Clock}
              label="High Priority On-Time"
              value={`${data.turnaround.highPriorityOnTimeRate.toFixed(0)}%`}
              sub="Within agreed SLA"
            />
          </div>

          {/* By job type */}
          {data.byJobType.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-4">
              <h2 className="font-semibold text-sm mb-4">Avg Turnaround by Job Type</h2>
              <div className="space-y-3">
                {data.byJobType.map((row) => {
                  const maxDays = Math.max(...data.byJobType.map((r) => r.avgDays), 1);
                  return (
                    <div key={row.jobType} className="flex items-center gap-3">
                      <p className="text-xs text-muted-foreground w-32 shrink-0 capitalize">
                        {row.jobType.replace(/_/g, " ")}
                      </p>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${(row.avgDays / maxDays) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold w-12 text-right">{fmt(row.avgDays)}</span>
                      <span className="text-xs text-muted-foreground w-16 text-right">({row.count} jobs)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Flag stats */}
          <div className="bg-card border border-border rounded-xl p-4">
            <h2 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              Issue Flag Summary
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-2xl font-bold">{data.flagStats.totalRaised}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Total raised</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-600">{data.flagStats.openCount}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Currently open</p>
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {data.flagStats.avgResolutionHours < 24
                    ? `${data.flagStats.avgResolutionHours.toFixed(1)}h`
                    : `${(data.flagStats.avgResolutionHours / 24).toFixed(1)}d`}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">Avg resolution time</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
