"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Textarea } from "@/src/components/ui/textarea";
import { Label } from "@/src/components/ui/label";
import { Badge } from "@/src/components/ui/badge";

interface PLSReviewActionsProps {
  jobId: string;
  jobNumber: string;
  plsReviewRoundTrips: number;
  userRole?: string;
  jobStatus: string;
  onActionComplete?: () => void;
}

export function PLSReviewActions({
  jobId,
  jobNumber,
  plsReviewRoundTrips,
  userRole,
  jobStatus,
  onActionComplete,
}: PLSReviewActionsProps) {
  const [approveOpen, setApproveOpen] = useState(false);
  const [correctionsOpen, setCorrectionsOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canReview = userRole === "pls_reviewer" && jobStatus === "pls_review";
  if (!canReview) return null;

  async function handleApprove(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/pls-approve`, { notes: notes.trim() || undefined });
      setApproveOpen(false);
      setNotes("");
      onActionComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestCorrections(e: React.FormEvent) {
    e.preventDefault();
    if (!notes.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/pls-request-corrections`, { notes: notes.trim() });
      setCorrectionsOpen(false);
      setNotes("");
      onActionComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request corrections");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        {plsReviewRoundTrips > 0 && (
          <Badge variant="outline" className="border-orange-300 text-orange-600 bg-orange-50 text-xs">
            {plsReviewRoundTrips} correction{plsReviewRoundTrips !== 1 ? "s" : ""}
          </Badge>
        )}
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 text-green-700 border-green-300 hover:bg-green-50"
          onClick={() => { setNotes(""); setApproveOpen(true); }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 text-yellow-700 border-yellow-300 hover:bg-yellow-50"
          onClick={() => { setNotes(""); setCorrectionsOpen(true); }}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Request Corrections
        </Button>
      </div>

      {/* Approve dialog */}
      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Job #{jobNumber}</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleApprove(e)} className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any notes for the record…"
                rows={3}
                className="mt-1.5"
              />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setApproveOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting} className="bg-green-600 hover:bg-green-700">
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Confirm Approval"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Request corrections dialog */}
      <Dialog open={correctionsOpen} onOpenChange={setCorrectionsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Request Corrections — Job #{jobNumber}</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleRequestCorrections(e)} className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Correction Notes <span className="text-destructive">*</span></Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe the required corrections clearly…"
                rows={4}
                required
                className="mt-1.5"
              />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCorrectionsOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting || !notes.trim()} variant="destructive">
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Send Back for Corrections"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
