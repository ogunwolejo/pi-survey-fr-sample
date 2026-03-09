"use client";

import { BarChart2, Clock, AlertTriangle, CheckSquare } from "lucide-react";

interface TurnaroundMetrics {
  avgDaysFieldToDelivery: number;
  avgDaysDraftingQueue: number;
  avgDaysPLSReview: number;
  plsRevisionRate: number;
  completedJobCount: number;
  highPriorityOnTimeRate: number;
}

interface JobTypeMetric {
  jobType: string;
  avgDays: number;
  count: number;
}

interface FlagStats {
  totalRaised: number;
  avgResolutionHours: number;
  openCount: number;
}

interface MetricsChartsProps {
  turnaround: TurnaroundMetrics;
  byJobType: JobTypeMetric[];
  flagStats: FlagStats;
  className?: string;
}

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
}

function StatCard({ icon: Icon, label, value, sub }: StatCardProps) {
  return (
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
}

const fmt = (n: number | null | undefined, unit = "d") =>
  n != null ? `${n.toFixed(1)}${unit}` : "—";

export function MetricsCharts({ turnaround, byJobType, flagStats, className }: MetricsChartsProps) {
  return (
    <div className={`space-y-6 ${className ?? ""}`}>
      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Clock}
          label="Avg Field → Delivery"
          value={fmt(turnaround.avgDaysFieldToDelivery)}
          sub={`${turnaround.completedJobCount} jobs completed`}
        />
        <StatCard
          icon={BarChart2}
          label="Avg Drafting Queue"
          value={fmt(turnaround.avgDaysDraftingQueue)}
          sub="Days in drafting"
        />
        <StatCard
          icon={CheckSquare}
          label="PLS Revision Rate"
          value={`${turnaround.plsRevisionRate.toFixed(0)}%`}
          sub="Jobs needing corrections"
        />
        <StatCard
          icon={Clock}
          label="High Priority On-Time"
          value={`${turnaround.highPriorityOnTimeRate.toFixed(0)}%`}
          sub="Within agreed SLA"
        />
      </div>

      {/* By job type */}
      {byJobType.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-semibold text-sm mb-4">Avg Turnaround by Job Type</h2>
          <div className="space-y-3">
            {byJobType.map((row) => {
              const maxDays = Math.max(...byJobType.map((r) => r.avgDays), 1);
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
                  <span className="text-xs text-muted-foreground w-16 text-right">({row.count})</span>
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
            <p className="text-2xl font-bold">{flagStats.totalRaised}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Total raised</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-yellow-600">{flagStats.openCount}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Currently open</p>
          </div>
          <div>
            <p className="text-2xl font-bold">
              {flagStats.avgResolutionHours < 24
                ? `${flagStats.avgResolutionHours.toFixed(1)}h`
                : `${(flagStats.avgResolutionHours / 24).toFixed(1)}d`}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Avg resolution</p>
          </div>
        </div>
      </div>
    </div>
  );
}
