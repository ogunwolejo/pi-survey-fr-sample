"use client";

import { TrendingUp, AlertCircle, Users } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";

interface CrewCapacity {
  id: string;
  name: string;
  crewNumber: number;
  availableSlots: number;
  scheduledJobs: number;
  maxCapacity: number;
  utilizationPct: number;
  overloaded: boolean;
}

interface CapacityProjectionProps {
  crews: CrewCapacity[];
  unassignedJobCount?: number;
  className?: string;
}

function utilizationColor(pct: number, overloaded: boolean) {
  if (overloaded) return "border-red-300 text-red-600 bg-red-50";
  if (pct >= 80) return "border-yellow-300 text-yellow-600 bg-yellow-50";
  return "border-green-300 text-green-600 bg-green-50";
}

function utilizationBarColor(pct: number, overloaded: boolean) {
  if (overloaded) return "bg-red-500";
  if (pct >= 80) return "bg-yellow-500";
  return "bg-primary";
}

export function CapacityProjection({ crews, unassignedJobCount, className }: CapacityProjectionProps) {
  if (crews.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center py-12 border border-dashed rounded-lg ${className ?? ""}`}>
        <Users className="h-8 w-8 text-muted-foreground opacity-30 mb-2" />
        <p className="text-sm text-muted-foreground">No crew data available</p>
      </div>
    );
  }

  const overloadedCount = crews.filter((c) => c.overloaded).length;
  const totalCapacity = crews.reduce((sum, c) => sum + c.maxCapacity, 0);
  const totalScheduled = crews.reduce((sum, c) => sum + c.scheduledJobs, 0);
  const overallPct = totalCapacity > 0 ? Math.round((totalScheduled / totalCapacity) * 100) : 0;

  return (
    <div className={`space-y-4 ${className ?? ""}`}>
      {/* Summary row */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="text-sm">
          <span className="font-bold text-2xl">{overallPct}%</span>
          <span className="text-muted-foreground ml-1.5">overall utilization</span>
        </div>
        {overloadedCount > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-red-600 font-medium">
            <AlertCircle className="h-3.5 w-3.5" />
            {overloadedCount} crew{overloadedCount !== 1 ? "s" : ""} overloaded
          </div>
        )}
        {(unassignedJobCount ?? 0) > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-yellow-700 font-medium">
            <AlertCircle className="h-3.5 w-3.5" />
            {unassignedJobCount} unassigned job{unassignedJobCount !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Per-crew breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {crews.map((crew) => (
          <div key={crew.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">
                  Crew #{crew.crewNumber} — {crew.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {crew.scheduledJobs} of {crew.maxCapacity} slots
                </p>
              </div>
              <Badge variant="outline" className={utilizationColor(crew.utilizationPct, crew.overloaded)}>
                {crew.overloaded ? "Overloaded" : `${crew.utilizationPct}%`}
              </Badge>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${utilizationBarColor(crew.utilizationPct, crew.overloaded)}`}
                style={{ width: `${Math.min(crew.utilizationPct, 100)}%` }}
              />
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3" />
              {crew.availableSlots} slot{crew.availableSlots !== 1 ? "s" : ""} available
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
