"use client";

import { MapPin, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";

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

interface FieldTrackingMapProps {
  crews: CrewTracking[];
  className?: string;
}

/**
 * Card-based field tracking map showing crew status, progress, and GPS location links.
 * A Google Maps embed can be substituted here when @vis.gl/react-google-maps is available
 * and NEXT_PUBLIC_GOOGLE_MAPS_KEY is set in the environment.
 */
export function FieldTrackingMap({ crews, className }: FieldTrackingMapProps) {
  if (crews.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center py-12 border border-dashed rounded-lg ${className ?? ""}`}>
        <MapPin className="h-8 w-8 text-muted-foreground opacity-30 mb-2" />
        <p className="text-sm text-muted-foreground">No active crews today</p>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${className ?? ""}`}>
      {crews.map((crew) => {
        const progressPct = crew.progress.total > 0
          ? Math.round((crew.progress.completed / crew.progress.total) * 100)
          : 0;

        return (
          <div key={crew.id} className="bg-card border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold text-sm">
                  Crew #{crew.crewNumber} — {crew.name}
                </p>
                {crew.gpsUpdatedAt && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Clock className="h-3 w-3" />
                    {new Date(crew.gpsUpdatedAt).toLocaleTimeString()}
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
                    {crew.progress.completed}/{crew.progress.total}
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

            {crew.currentLat !== null && crew.currentLng !== null ? (
              <a
                href={`https://maps.google.com/?q=${crew.currentLat},${crew.currentLng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <MapPin className="h-3 w-3" />
                View on Map
              </a>
            ) : (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3 opacity-40" />
                No GPS location
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
