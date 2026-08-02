"use client";

import { MapPin, Plus, Clock, Loader2 } from "lucide-react";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { ScrollArea } from "@/src/components/ui/scroll-area";
import type { AvailableJob, DistanceInfo } from "@/src/hooks/useRouteBuilder";
import { cn } from "@/src/lib/utils";

const LONG_OVERDUE_DAYS = 7;

function overdueDays(dueDate: string | null): number | null {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.floor((today.getTime() - due.getTime()) / 86_400_000);
  return days > 0 ? days : null;
}

interface RouteJobPoolProps {
  jobs: AvailableJob[];
  loading: boolean;
  selectedJobIds: string[];
  distanceMap: Map<string, DistanceInfo | null>;
  loadingDistances: boolean;
  initialJobId?: string | null;
  onSelectJob: (jobId: string) => void;
}

export function RouteJobPool({
  jobs,
  loading,
  selectedJobIds,
  distanceMap,
  loadingDistances,
  initialJobId,
  onSelectJob,
}: RouteJobPoolProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
        <MapPin className="h-8 w-8 mb-2 opacity-50" />
        <p className="text-sm font-medium">No available jobs</p>
        <p className="text-xs mt-1">
          No unfinished jobs are available for this crew on or before the selected date.
        </p>
      </div>
    );
  }

  const selectedSet = new Set(selectedJobIds);

  return (
    <ScrollArea className="h-full">
      <div className="space-y-1 pr-2">
        {jobs.map((job) => {
          const isSelected = selectedSet.has(job.id);
          const isIncoming = job.id === initialJobId;
          const distance = distanceMap.get(job.id);
          const daysOverdue = overdueDays(job.internalDueDate);
          const isLongOverdue = (daysOverdue ?? 0) >= LONG_OVERDUE_DAYS;

          return (
            <div
              key={job.id}
              className={cn(
                "flex items-center gap-3 rounded-md border px-3 py-2 text-sm transition-colors",
                isSelected
                  ? "border-primary/30 bg-primary/5 opacity-50"
                  : isLongOverdue
                    ? "border-red-300 bg-red-50 hover:bg-red-100 cursor-pointer dark:border-red-800 dark:bg-red-950/30"
                    : "border-border hover:bg-accent/50 cursor-pointer",
                isIncoming && !isSelected && "ring-2 ring-orange-400"
              )}
              onClick={() => {
                if (!isSelected) onSelectJob(job.id);
              }}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium truncate">
                    {job.jobNumber}
                  </span>
                  {job.order?.surveyType && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      {job.order.surveyType}
                    </Badge>
                  )}
                  {isIncoming && (
                    <Badge className="text-[10px] px-1.5 py-0 bg-orange-500">
                      Incoming
                    </Badge>
                  )}
                  {isLongOverdue && daysOverdue != null && (
                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                      Long overdue · {daysOverdue}d
                    </Badge>
                  )}
                  {!isLongOverdue && daysOverdue != null && (
                    <Badge className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:bg-amber-900/40 dark:text-amber-200">
                      Overdue · {daysOverdue}d
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {job.order
                    ? `${job.order.propertyAddressLine1}, ${job.order.propertyCity}`
                    : "No address"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedJobIds.length > 0 && !isSelected && (
                  loadingDistances ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  ) : distance != null ? (
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {distance.distanceKm.toFixed(1)} km
                      </span>
                      {distance.durationMinutes > 0 && (
                        <span className="text-[10px] text-muted-foreground/70 tabular-nums flex items-center gap-0.5">
                          <Clock className="h-2.5 w-2.5" />
                          {distance.durationMinutes}m
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {job.propertyLat == null ? "No GPS" : "N/A"}
                    </span>
                  )
                )}

                {!isSelected && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectJob(job.id);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
