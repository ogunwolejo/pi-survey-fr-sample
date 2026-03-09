"use client";

import { Badge } from "@/src/components/ui/badge";
import { PipelineCard, type PipelineJobCard } from "./PipelineCard";
import { JOB_STATUS_LABELS } from "@/src/enums/job-status";

interface PipelineColumnProps {
  status: string;
  jobs: PipelineJobCard[];
  isPrimaryQueue?: boolean;
  userRole?: string;
  onTransitioned?: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  field_complete: "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800",
  ready_for_drafting: "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800",
  drafting: "bg-violet-50 dark:bg-violet-950/40 border-violet-200 dark:border-violet-800",
  drafted: "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800",
  pls_review: "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800",
  awaiting_corrections: "bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800",
  ready_for_delivery: "bg-green-50 dark:bg-green-950/40 border-green-200 dark:border-green-800",
};

const STATUS_HEADER_COLORS: Record<string, string> = {
  field_complete: "text-blue-700 dark:text-blue-400",
  ready_for_drafting: "text-indigo-700 dark:text-indigo-400",
  drafting: "text-violet-700 dark:text-violet-400",
  drafted: "text-purple-700 dark:text-purple-400",
  pls_review: "text-amber-700 dark:text-amber-400",
  awaiting_corrections: "text-orange-700 dark:text-orange-400",
  ready_for_delivery: "text-green-700 dark:text-green-400",
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  field_complete: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  ready_for_drafting: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  drafting: "bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200",
  drafted: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  pls_review: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  awaiting_corrections: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  ready_for_delivery: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
};

export function PipelineColumn({ status, jobs, isPrimaryQueue = false, userRole, onTransitioned }: PipelineColumnProps) {
  const label =
    JOB_STATUS_LABELS[status as keyof typeof JOB_STATUS_LABELS] ?? status.replace(/_/g, " ");

  const sortedJobs = [...jobs].sort((a, b) => {
    if (a.daysUntilDue === null && b.daysUntilDue === null) return 0;
    if (a.daysUntilDue === null) return 1;
    if (b.daysUntilDue === null) return -1;
    return a.daysUntilDue - b.daysUntilDue;
  });

  const colBg = STATUS_COLORS[status] ?? "bg-muted/30 border-border";
  const headerColor = STATUS_HEADER_COLORS[status] ?? "text-foreground";
  const badgeColor = STATUS_BADGE_COLORS[status] ?? "bg-muted text-muted-foreground";

  return (
    <div
      className={`flex flex-col rounded-lg border ${colBg} min-w-[260px] max-w-[280px] shrink-0 ${
        isPrimaryQueue ? "ring-2 ring-primary ring-offset-2" : ""
      }`}
    >
      {/* Column header */}
      <div className="px-3 py-2.5 border-b border-inherit">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-semibold uppercase tracking-wider ${headerColor}`}>
            {label}
          </span>
          <span
            className={`text-xs font-bold tabular-nums rounded-full px-2 py-0.5 ${badgeColor}`}
          >
            {jobs.length}
          </span>
        </div>
        {isPrimaryQueue && (
          <p className="text-[10px] text-primary mt-1 font-medium">Your queue</p>
        )}
      </div>

      {/* Cards */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 max-h-[calc(100vh-220px)]">
        {sortedJobs.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs text-muted-foreground italic">No jobs</p>
          </div>
        ) : (
          sortedJobs.map((job) => (
            <PipelineCard
              key={job.id}
              job={job}
              userRole={userRole}
              onTransitioned={onTransitioned}
            />
          ))
        )}
      </div>
    </div>
  );
}
