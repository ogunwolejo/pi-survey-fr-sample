"use client";

import { useState, useEffect, useCallback } from "react";
import { RefreshCw, Users, TrendingUp, AlertCircle } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";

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

export default function CapacityPage() {
  const [data, setData] = useState<CapacityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<CapacityData>(`/api/dashboard/capacity?date=${date}`);
      setData(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const utilizationColor = (pct: number, overloaded: boolean) => {
    if (overloaded) return "border-red-300 text-red-600 bg-red-50";
    if (pct >= 80) return "border-yellow-300 text-yellow-600 bg-yellow-50";
    return "border-green-300 text-green-600 bg-green-50";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Crew Capacity</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Scheduling availability and utilization</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="text-sm border border-border rounded-md px-2 py-1.5 bg-background"
          />
          <Button variant="outline" size="sm" onClick={() => void fetchData()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {data?.unassignedJobCount !== undefined && data.unassignedJobCount > 0 && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-yellow-200 bg-yellow-50 text-sm text-yellow-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{data.unassignedJobCount}</strong> job{data.unassignedJobCount !== 1 ? "s" : ""} are unassigned for this date
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      ) : !data || data.crews.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-lg">
          <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm text-muted-foreground">No crews available for this date</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.crews.map((crew) => (
            <div key={crew.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">
                    Crew #{crew.crewNumber} — {crew.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {crew.scheduledJobs} of {crew.maxCapacity} slots used
                  </p>
                </div>
                <Badge variant="outline" className={utilizationColor(crew.utilizationPct, crew.overloaded)}>
                  {crew.overloaded ? "Overloaded" : `${crew.utilizationPct}%`}
                </Badge>
              </div>
              <div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${crew.overloaded ? "bg-red-500" : crew.utilizationPct >= 80 ? "bg-yellow-500" : "bg-primary"}`}
                    style={{ width: `${Math.min(crew.utilizationPct, 100)}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  {crew.availableSlots} slots available
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
