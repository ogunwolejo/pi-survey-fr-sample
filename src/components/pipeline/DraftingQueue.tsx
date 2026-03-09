"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Clock, Zap, User, CheckCircle2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";

interface DraftingJob {
  id: string;
  jobNumber: string;
  status: string;
  internalDueDate: string | null;
  isAlta: boolean;
  claimedById: string | null;
  claimedAt: string | null;
  claimedBy: { id: string; name: string } | null;
  order: { propertyAddressLine1: string; propertyCity: string } | null;
  documentMetadata: { id: string }[];
}

interface ThroughputData {
  total: number;
  date: string;
  byDrafter: Array<{ id: string; name: string; count: number }>;
}

interface DraftingQueueProps {
  currentUserId: string;
  userRole?: string;
}

export function DraftingQueue({ currentUserId, userRole }: DraftingQueueProps) {
  const router = useRouter();
  const [jobs, setJobs] = useState<DraftingJob[]>([]);
  const [throughput, setThroughput] = useState<ThroughputData | null>(null);
  const [loading, setLoading] = useState(true);
  const [claimLoading, setClaimLoading] = useState<string | null>(null);

  const canAct = userRole === "drafter" || userRole === "pls_assistant" ||
                 userRole === "admin" || userRole === "office_manager";

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [queueRes, throughputRes] = await Promise.all([
        api.get<DraftingJob[]>("/api/jobs/drafting-queue"),
        api.get<ThroughputData>("/api/jobs/drafting-throughput"),
      ]);
      setJobs(queueRes.data);
      setThroughput(throughputRes.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchData(); }, [fetchData]);

  async function handleClaim(jobId: string) {
    setClaimLoading(jobId);
    try {
      await api.post(`/api/jobs/${jobId}/claim`);
      await fetchData();
    } catch {
      // ignore
    } finally {
      setClaimLoading(null);
    }
  }

  async function handleUnclaim(jobId: string) {
    setClaimLoading(jobId);
    try {
      await api.post(`/api/jobs/${jobId}/unclaim`);
      await fetchData();
    } catch {
      // ignore
    } finally {
      setClaimLoading(null);
    }
  }

  const readyJobs = jobs.filter((j) => j.status === "ready_for_drafting");
  const correctionJobs = jobs.filter((j) => j.status === "awaiting_corrections");

  return (
    <div className="space-y-6">
      {/* Header + throughput */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-base font-semibold">Drafting Queue</h2>
          <p className="text-sm text-muted-foreground">
            Claim jobs to prevent duplicate drafting
          </p>
        </div>
        <div className="flex items-center gap-3">
          {throughput && (
            <div className="flex items-center gap-2 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 rounded-lg px-3 py-1.5">
              <Zap className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
              <span className="text-sm font-semibold text-green-700 dark:text-green-300">
                {throughput.total} drafted today
              </span>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchData()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Per-drafter throughput */}
      {throughput && throughput.byDrafter.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {throughput.byDrafter.map((d) => (
            <div
              key={d.id}
              className="flex items-center gap-1.5 bg-card border border-border rounded-full px-3 py-1 text-xs"
            >
              <User className="h-3 w-3 text-muted-foreground" />
              <span className="font-medium">{d.name}</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-bold text-primary">{d.count}</span>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Ready for Drafting */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Ready for Drafting ({readyJobs.length})
            </h3>
            {readyJobs.length === 0 ? (
              <div className="text-center py-6 bg-muted/20 rounded-lg border border-dashed border-border">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground mx-auto mb-1 opacity-50" />
                <p className="text-xs text-muted-foreground">Queue is empty</p>
              </div>
            ) : (
              <div className="space-y-2">
                {readyJobs.map((job) => (
                  <DraftingJobRow
                    key={job.id}
                    job={job}
                    currentUserId={currentUserId}
                    canAct={canAct}
                    claimLoading={claimLoading}
                    onClaim={handleClaim}
                    onUnclaim={handleUnclaim}
                    onNavigate={() => router.push(`/jobs/${job.id}`)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Awaiting Corrections */}
          {correctionJobs.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Awaiting Corrections ({correctionJobs.length})
              </h3>
              <div className="space-y-2">
                {correctionJobs.map((job) => (
                  <DraftingJobRow
                    key={job.id}
                    job={job}
                    currentUserId={currentUserId}
                    canAct={canAct}
                    claimLoading={claimLoading}
                    onClaim={handleClaim}
                    onUnclaim={handleUnclaim}
                    onNavigate={() => router.push(`/jobs/${job.id}`)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface DraftingJobRowProps {
  job: DraftingJob;
  currentUserId: string;
  canAct: boolean;
  claimLoading: string | null;
  onClaim: (jobId: string) => Promise<void>;
  onUnclaim: (jobId: string) => Promise<void>;
  onNavigate: () => void;
}

function DraftingJobRow({
  job,
  currentUserId,
  canAct,
  claimLoading,
  onClaim,
  onUnclaim,
  onNavigate,
}: DraftingJobRowProps) {
  const address = job.order
    ? `${job.order.propertyAddressLine1}, ${job.order.propertyCity}`
    : "No address";

  const isClaimed = !!job.claimedById;
  const isClaimedByMe = job.claimedById === currentUserId;
  const isLoading = claimLoading === job.id;

  const daysUntilDue = job.internalDueDate
    ? Math.ceil((new Date(job.internalDueDate).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
        isClaimedByMe
          ? "border-primary/30 bg-primary/5"
          : isClaimed
          ? "border-border bg-muted/20"
          : "border-border bg-card hover:bg-muted/20 cursor-pointer"
      }`}
      onClick={!isClaimed ? onNavigate : undefined}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="font-mono font-bold text-sm text-primary cursor-pointer hover:underline"
            onClick={(e) => { e.stopPropagation(); onNavigate(); }}
          >
            {job.jobNumber}
          </span>
          <StatusBadge status={job.status} />
          {job.isAlta && (
            <Badge variant="outline" className="text-[10px] py-0 px-1 text-purple-600 border-purple-300">
              ALTA
            </Badge>
          )}
          {job.documentMetadata.length > 0 && (
            <Badge variant="secondary" className="text-[10px]">
              {job.documentMetadata.length} files
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate mt-0.5">{address}</p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {daysUntilDue !== null && (
          <span
            className={`flex items-center gap-1 text-xs tabular-nums ${
              daysUntilDue < 2 ? "text-red-600" : daysUntilDue < 5 ? "text-yellow-600" : "text-muted-foreground"
            }`}
          >
            <Clock className="h-3 w-3" />
            {daysUntilDue}d
          </span>
        )}

        {isClaimed && (
          <span className="text-xs text-muted-foreground">
            {isClaimedByMe ? "You" : job.claimedBy?.name ?? "Claimed"}
          </span>
        )}

        {canAct && (
          <div onClick={(e) => e.stopPropagation()}>
            {isClaimedByMe ? (
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                disabled={isLoading}
                onClick={() => void onUnclaim(job.id)}
              >
                {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Unclaim"}
              </Button>
            ) : !isClaimed ? (
              <Button
                size="sm"
                className="h-7 text-xs"
                disabled={isLoading}
                onClick={() => void onClaim(job.id)}
              >
                {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Claim"}
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
