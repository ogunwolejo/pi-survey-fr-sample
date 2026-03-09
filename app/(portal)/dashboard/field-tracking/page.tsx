"use client";

import { useState, useEffect, useCallback } from "react";
import { RefreshCw, MapPin, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";

interface CrewTracking {
  id: string;
  name: string;
  crewNumber: number;
  currentLat: number | null;
  currentLng: number | null;
  gpsUpdatedAt: string | null;
  progress: { completed: number; total: number };
  isIdle: boolean;
  status: "active" | "idle";
}

interface FieldTrackingData {
  crews: CrewTracking[];
  asOf: string;
}

export default function FieldTrackingPage() {
  const [data, setData] = useState<FieldTrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const { joinRoom, on } = useSocket();

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get<FieldTrackingData>("/api/dashboard/field-tracking");
      setData(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  useEffect(() => {
    joinRoom("dashboard:field-tracking");
    const off = on("field:crew-update", () => void fetchData());
    return () => off();
  }, [joinRoom, on, fetchData]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Field Tracking</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Live crew progress and location</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void fetchData()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-6 w-14 rounded-full" />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : !data || data.crews.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-lg">
          <MapPin className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm text-muted-foreground">No active crews today</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.crews.map((crew) => {
            const progressPct = crew.progress.total > 0
              ? Math.round((crew.progress.completed / crew.progress.total) * 100)
              : 0;

            return (
              <div key={crew.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">
                      Crew #{crew.crewNumber} — {crew.name}
                    </p>
                    {crew.gpsUpdatedAt && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" />
                        Updated {new Date(crew.gpsUpdatedAt).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className={crew.isIdle
                      ? "border-yellow-300 text-yellow-600 bg-yellow-50"
                      : "border-green-300 text-green-600 bg-green-50"
                    }
                  >
                    {crew.isIdle ? (
                      <><AlertTriangle className="h-3 w-3 mr-1" />Idle</>
                    ) : (
                      <><CheckCircle2 className="h-3 w-3 mr-1" />Active</>
                    )}
                  </Badge>
                </div>

                {crew.progress.total > 0 && (
                  <div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                      <span>Progress</span>
                      <span className="font-semibold text-foreground">
                        {crew.progress.completed}/{crew.progress.total} jobs
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {crew.currentLat !== null && crew.currentLng !== null && (
                  <a
                    href={`https://maps.google.com/?q=${crew.currentLat},${crew.currentLng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <MapPin className="h-3 w-3" />
                    View on Map
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}

      {data && (
        <p className="text-xs text-muted-foreground text-right">
          Last updated: {new Date(data.asOf).toLocaleTimeString()}
        </p>
      )}
    </div>
  );
}
