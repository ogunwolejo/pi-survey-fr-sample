"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock, RotateCcw, User, ChevronRight, Loader2 } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { api } from "@/src/lib/api-client";

export interface PipelineJobCard {
  id: string;
  jobNumber: string;
  propertyAddress: string;
  status: string;
  internalDueDate: string | null;
  daysUntilDue: number | null;
  daysInCurrentStatus: number | null;
  claimedBy: { id: string; name: string } | null;
  hasOpenCriticalFlags: boolean;
  isAlta: boolean;
  complexityTag: string | null;
  plsReviewRoundTrips: number;
}

interface PipelineCardProps {
  job: PipelineJobCard;
  userRole?: string;
  onTransitioned?: () => void;
}

// Map of which roles can advance from which status
const NEXT_STATUS: Record<string, { toStatus: string; label: string; roles: string[] }[]> = {
  field_complete: [
    { toStatus: "ready_for_drafting", label: "Send to Drafting", roles: ["office_manager", "admin", "crew_manager"] },
  ],
  ready_for_drafting: [
    { toStatus: "drafting", label: "Start Drafting", roles: ["drafter", "pls_assistant", "office_manager", "admin"] },
  ],
  drafting: [
    { toStatus: "drafted", label: "Mark Drafted", roles: ["drafter", "pls_assistant", "office_manager", "admin"] },
  ],
  drafted: [
    { toStatus: "pls_review", label: "Send for PLS Review", roles: ["office_manager", "admin"] },
  ],
  pls_review: [
    { toStatus: "ready_for_delivery", label: "Approve", roles: ["pls_reviewer", "office_manager", "admin"] },
    { toStatus: "awaiting_corrections", label: "Request Corrections", roles: ["pls_reviewer", "office_manager", "admin"] },
  ],
  awaiting_corrections: [
    { toStatus: "drafting", label: "Back to Drafting", roles: ["drafter", "pls_assistant", "office_manager", "admin"] },
  ],
  complete: [
    { toStatus: "ready_for_delivery", label: "Return to Delivery", roles: ["office_manager", "admin"] },
  ],
};

function urgencyClass(daysUntilDue: number | null): string {
  if (daysUntilDue === null) return "border-border";
  if (daysUntilDue < 2) return "border-red-400";
  if (daysUntilDue < 5) return "border-yellow-400";
  return "border-green-400";
}

function dueLabelClass(daysUntilDue: number | null): string {
  if (daysUntilDue === null) return "text-muted-foreground";
  if (daysUntilDue < 2) return "text-red-600 dark:text-red-400 font-semibold";
  if (daysUntilDue < 5) return "text-yellow-600 dark:text-yellow-400";
  return "text-green-600 dark:text-green-400";
}

function dueLabel(date: string | null, daysUntilDue: number | null): string {
  if (!date) return "No due date";
  const formatted = new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  if (daysUntilDue === null) return formatted;
  if (daysUntilDue < 0) return `${formatted} (${Math.abs(daysUntilDue)}d overdue)`;
  if (daysUntilDue === 0) return `${formatted} (Today)`;
  return `${formatted} (${daysUntilDue}d)`;
}

export function PipelineCard({ job, userRole, onTransitioned }: PipelineCardProps) {
  const router = useRouter();
  const [transitioning, setTransitioning] = useState<string | null>(null);

  const availableActions = (NEXT_STATUS[job.status] ?? []).filter(
    (a) => !userRole || a.roles.includes(userRole)
  );

  const handleTransition = async (e: React.MouseEvent, toStatus: string) => {
    e.stopPropagation();
    setTransitioning(toStatus);
    try {
      await api.post(`/api/jobs/${job.id}/transition`, { toStatus });
      onTransitioned?.();
    } catch {
      // errors handled by parent re-fetch
    } finally {
      setTransitioning(null);
    }
  };

  return (
    <div
      className={`bg-card rounded-md border-l-4 ${urgencyClass(job.daysUntilDue)} border border-border shadow-sm hover:shadow-md cursor-pointer transition-all p-3 space-y-2 group`}
      onClick={() => router.push(`/jobs/${job.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && router.push(`/jobs/${job.id}`)}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono font-bold text-sm text-primary leading-none">
            {job.jobNumber}
          </span>
          {job.isAlta && (
            <Badge
              variant="outline"
              className="text-[10px] py-0 px-1 text-purple-600 border-purple-300 dark:text-purple-400 dark:border-purple-700 leading-tight"
            >
              ALTA
            </Badge>
          )}
          {job.complexityTag === "complex" && (
            <Badge
              variant="outline"
              className="text-[10px] py-0 px-1 text-orange-600 border-orange-300 dark:text-orange-400 leading-tight"
            >
              Complex
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          {job.hasOpenCriticalFlags && (
            <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" aria-label="Open critical flags" />
          )}
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
      </div>

      {/* Address */}
      <p className="text-xs text-muted-foreground truncate leading-snug">
        {job.propertyAddress || "No address"}
      </p>

      {/* Footer row */}
      <div className="flex items-center justify-between gap-1 flex-wrap">
        <div className="flex items-center gap-2">
          {job.internalDueDate !== null && (
            <span className={`text-[11px] flex items-center gap-0.5 ${dueLabelClass(job.daysUntilDue)}`}>
              <Clock className="h-3 w-3" />
              {dueLabel(job.internalDueDate, job.daysUntilDue)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {job.daysInCurrentStatus !== null && (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {job.daysInCurrentStatus}d in stage
            </span>
          )}
          {job.plsReviewRoundTrips > 0 && (
            <span
              className="flex items-center gap-0.5 text-[11px] text-orange-500"
              title={`${job.plsReviewRoundTrips} correction round-trip(s)`}
            >
              <RotateCcw className="h-3 w-3" />
              {job.plsReviewRoundTrips}
            </span>
          )}
        </div>
      </div>

      {/* Claimed by */}
      {job.claimedBy && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground pt-0.5 border-t border-border/50">
          <User className="h-3 w-3" />
          <span>{job.claimedBy.name}</span>
        </div>
      )}

      {/* Action buttons */}
      {availableActions.length > 0 && (
        <div
          className="flex flex-wrap gap-1 pt-1 border-t border-border/50"
          onClick={(e) => e.stopPropagation()}
        >
          {availableActions.map((action) => (
            <Button
              key={action.toStatus}
              size="sm"
              variant={action.toStatus === "awaiting_corrections" ? "destructive" : "secondary"}
              className="h-6 text-[11px] px-2 py-0"
              disabled={transitioning !== null || job.hasOpenCriticalFlags}
              onClick={(e) => void handleTransition(e, action.toStatus)}
              title={job.hasOpenCriticalFlags ? "Resolve critical flags first" : undefined}
            >
              {transitioning === action.toStatus && (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              )}
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
