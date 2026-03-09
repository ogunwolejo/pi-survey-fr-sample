"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Clock, CheckCheck, AlertCircle, RotateCcw } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Textarea } from "@/src/components/ui/textarea";
import { Label } from "@/src/components/ui/label";

interface ReviewJob {
  id: string;
  jobNumber: string;
  status: string;
  internalDueDate: string | null;
  plsReviewRoundTrips: number;
  isAlta: boolean;
  team: string;
  assignedCrew: { id: string; name: string } | null;
  order: { propertyAddressLine1: string; propertyCity: string } | null;
}

interface PLSReviewQueueProps {
  userRole?: string;
}

export function PLSReviewQueue({ userRole }: PLSReviewQueueProps) {
  const router = useRouter();
  const [jobs, setJobs] = useState<ReviewJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [approveJob, setApproveJob] = useState<ReviewJob | null>(null);
  const [correctionsJob, setCorrectionsJob] = useState<ReviewJob | null>(null);
  const [notes, setNotes] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isReviewer = userRole === "pls_reviewer" || userRole === "admin" || userRole === "office_manager";

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<ReviewJob[]>("/api/jobs/pls-review-queue");
      setJobs(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchQueue(); }, [fetchQueue]);

  async function handleApprove(e: React.FormEvent) {
    e.preventDefault();
    if (!approveJob) return;
    setActionLoading(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${approveJob.id}/pls-approve`, { notes: notes.trim() || undefined });
      setApproveJob(null);
      setNotes("");
      await fetchQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRequestCorrections(e: React.FormEvent) {
    e.preventDefault();
    if (!correctionsJob || !notes.trim()) return;
    setActionLoading(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${correctionsJob.id}/pls-request-corrections`, {
        correctionNotes: notes.trim(),
      });
      setCorrectionsJob(null);
      setNotes("");
      await fetchQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request corrections");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-base font-semibold">PLS Review Queue</h2>
          <p className="text-sm text-muted-foreground">
            {jobs.length} job{jobs.length !== 1 ? "s" : ""} awaiting PLS review
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void fetchQueue()}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-12 bg-muted/20 rounded-lg border border-dashed border-border">
          <CheckCheck className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
          <p className="text-sm font-medium text-muted-foreground">All clear — no jobs waiting for review</p>
        </div>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => {
            const address = job.order
              ? `${job.order.propertyAddressLine1}, ${job.order.propertyCity}`
              : "No address";
            const daysUntilDue = job.internalDueDate
              ? Math.ceil((new Date(job.internalDueDate).getTime() - Date.now()) / 86400000)
              : null;

            return (
              <div
                key={job.id}
                className="flex items-center gap-3 p-4 bg-card border border-border rounded-lg"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      className="font-mono font-bold text-sm text-primary hover:underline"
                      onClick={() => router.push(`/jobs/${job.id}`)}
                    >
                      {job.jobNumber}
                    </button>
                    <StatusBadge status={job.status} />
                    {job.isAlta && (
                      <Badge variant="outline" className="text-[10px] py-0 px-1 text-purple-600 border-purple-300">
                        ALTA
                      </Badge>
                    )}
                    {job.plsReviewRoundTrips > 0 && (
                      <Badge variant="outline" className="text-[10px] py-0 px-1 text-orange-600 border-orange-300 flex items-center gap-0.5">
                        <RotateCcw className="h-2.5 w-2.5" />
                        {job.plsReviewRoundTrips}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{address}</p>
                  {job.assignedCrew && (
                    <p className="text-xs text-muted-foreground">Crew: {job.assignedCrew.name}</p>
                  )}
                </div>

                {daysUntilDue !== null && (
                  <span
                    className={`flex items-center gap-1 text-xs tabular-nums shrink-0 ${
                      daysUntilDue < 2 ? "text-red-600" : daysUntilDue < 5 ? "text-yellow-600" : "text-muted-foreground"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {daysUntilDue}d
                  </span>
                )}

                {isReviewer && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-destructive/40 text-destructive hover:bg-destructive hover:text-white"
                      onClick={() => { setCorrectionsJob(job); setNotes(""); setError(null); }}
                    >
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Corrections
                    </Button>
                    <Button
                      size="sm"
                      className="h-7 text-xs bg-green-600 hover:bg-green-700"
                      onClick={() => { setApproveJob(job); setNotes(""); setError(null); }}
                    >
                      <CheckCheck className="h-3 w-3 mr-1" />
                      Approve
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Approve dialog */}
      <Dialog open={!!approveJob} onOpenChange={(o) => !o && setApproveJob(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCheck className="h-5 w-5 text-green-600" />
              Approve Job {approveJob?.jobNumber}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleApprove(e)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>PLS Sign-Off Notes (optional)</Label>
              <Textarea
                placeholder="Add any notes for this approval…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setApproveJob(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={actionLoading} className="bg-green-600 hover:bg-green-700">
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Confirm Approval
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Request Corrections dialog */}
      <Dialog open={!!correctionsJob} onOpenChange={(o) => !o && setCorrectionsJob(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Request Corrections — {correctionsJob?.jobNumber}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleRequestCorrections(e)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Correction Notes <span className="text-destructive">*</span></Label>
              <Textarea
                required
                placeholder="Describe what needs to be corrected…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCorrectionsJob(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={actionLoading || !notes.trim()}>
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Send for Corrections
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
