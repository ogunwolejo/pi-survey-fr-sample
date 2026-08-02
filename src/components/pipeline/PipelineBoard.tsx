"use client";

import { useState } from "react";
import { Filter, MountainSnow, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { usePipelineBoard } from "@/src/hooks/usePipelineBoard";
import { PipelineColumn } from "./PipelineColumn";

const PIPELINE_STATUSES = [
  "field_complete",
  "ready_for_drafting",
  "drafting",
  "drafted",
  "pls_review",
  "awaiting_corrections",
  "ready_for_delivery",
  "complete",
] as const;

interface PipelineBoardProps {
  userRole?: string;
  defaultTeam?: string;
}

const PRIMARY_QUEUE_BY_ROLE: Record<string, string> = {
  drafter: "ready_for_drafting",
  pls_reviewer: "pls_review",
  pls_assistant: "ready_for_drafting",
};

export function PipelineBoard({ userRole, defaultTeam }: PipelineBoardProps) {
  return <PipelineBoardInner userRole={userRole} defaultTeam={defaultTeam} />;
}

function PipelineBoardInner({ userRole, defaultTeam }: PipelineBoardProps) {
  const [altaFilter, setAltaFilter] = useState<boolean | null>(null);

  const { columns, loading, error, refetch } = usePipelineBoard({
    team: defaultTeam,
    isAlta: altaFilter,
  });

  const primaryQueueStatus = userRole ? PRIMARY_QUEUE_BY_ROLE[userRole] : undefined;
  const totalJobs = columns.reduce((sum, col) => sum + col.jobs.length, 0);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={altaFilter === null ? "default" : "outline"}
              onClick={() => setAltaFilter(null)}
              className="h-7 text-xs"
            >
              All
            </Button>
            <Button
              size="sm"
              variant={altaFilter === true ? "default" : "outline"}
              onClick={() => setAltaFilter(true)}
              className="h-7 text-xs"
            >
              ALTA only
            </Button>
            <Button
              size="sm"
              variant={altaFilter === false ? "default" : "outline"}
              onClick={() => setAltaFilter(false)}
              className="h-7 text-xs"
            >
              Non-ALTA
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">
            {totalJobs} {totalJobs === 1 ? "job" : "jobs"}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={loading}
            className="h-7"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Board */}
      {loading && columns.length === 0 ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max">
            {PIPELINE_STATUSES.map((status) => {
              const col = columns.find((c) => c.status === status);
              return (
                <PipelineColumn
                  key={status}
                  status={status}
                  jobs={col?.jobs ?? []}
                  isPrimaryQueue={status === primaryQueueStatus}
                  userRole={userRole}
                  onTransitioned={() => void refetch()}
                />
              );
            })}
          </div>
        </div>
      )}

      {!loading && totalJobs === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <MountainSnow className="h-10 w-10 text-muted-foreground opacity-30 mb-3" />
          <p className="text-sm text-muted-foreground">No jobs in the pipeline right now.</p>
        </div>
      )}
    </div>
  );
}
