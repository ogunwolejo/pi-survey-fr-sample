"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/src/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { Button } from "@/src/components/ui/button";
import { api, ApiClientError } from "@/src/lib/api-client";

interface Crew {
  id: string;
  name: string;
  isActive: boolean;
}

interface CrewAssignmentModalProps {
  open: boolean;
  onClose: () => void;
  jobId: string;
  jobNumber: string;
  dueDate?: string | null;
  onSuccess?: () => void;
}

export function CrewAssignmentModal({
  open,
  onClose,
  jobId,
  jobNumber,
  dueDate,
  onSuccess,
}: CrewAssignmentModalProps) {
  const [crews, setCrews] = useState<Crew[]>([]);
  const [crewsLoading, setCrewsLoading] = useState(false);
  const [crewId, setCrewId] = useState("");
  const [fieldDate, setFieldDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCrewsLoading(true);
    setError(null);
    setCrewId("");
    setFieldDate("");
    setNotes("");
    api
      .get<Crew[]>("/api/crews")
      .then((res) => setCrews((res.data ?? []).filter((c) => c.isActive)))
      .catch(() => setError("Failed to load crews"))
      .finally(() => setCrewsLoading(false));
  }, [open]);

  const dueDateMax = dueDate ? new Date(dueDate).toISOString().split("T")[0] : undefined;

  function getDaysBeforeDue(): number | null {
    if (!fieldDate || !dueDate) return null;
    const field = new Date(fieldDate + "T00:00:00");
    const due = new Date(dueDate.split("T")[0] + "T00:00:00");
    const diff = Math.round((due.getTime() - field.getTime()) / 86_400_000);
    return diff;
  }

  const daysBefore = getDaysBeforeDue();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!crewId || !fieldDate) {
      setError("Crew and field date are required");
      return;
    }
    if (dueDate && dueDateMax && fieldDate > dueDateMax) {
      setError("Field date must be on or before the due date");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.put(`/api/jobs/${jobId}/assign`, {
        crewId,
        fieldDate,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to assign crew");
    } finally {
      setSubmitting(false);
    }
  }

  const today = new Date().toISOString().split("T")[0] ?? "";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Crew — {jobNumber}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="crew-select">Field Crew *</Label>
            {crewsLoading ? (
              <div className="h-9 rounded-md bg-muted animate-pulse" />
            ) : (
              <Select value={crewId} onValueChange={setCrewId}>
                <SelectTrigger id="crew-select" className="w-full">
                  <SelectValue placeholder="Select a crew…" />
                </SelectTrigger>
                <SelectContent>
                  {crews.map((crew) => (
                    <SelectItem key={crew.id} value={crew.id}>
                      {crew.name}
                    </SelectItem>
                  ))}
                  {crews.length === 0 && (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      No active crews found
                    </div>
                  )}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="field-date">Field Date *</Label>
            <Input
              id="field-date"
              type="date"
              value={fieldDate}
              min={today}
              max={dueDateMax}
              onChange={(e) => setFieldDate(e.target.value)}
              required
            />
            {fieldDate && daysBefore !== null && daysBefore >= 0 && (
              <p className="text-xs text-muted-foreground">
                {daysBefore === 0
                  ? "Field date is on the due date"
                  : `${daysBefore} day${daysBefore === 1 ? "" : "s"} before the due date`}
              </p>
            )}
            {fieldDate && daysBefore !== null && daysBefore < 0 && (
              <p className="text-xs text-destructive font-medium">
                Field date is {Math.abs(daysBefore)} day{Math.abs(daysBefore) === 1 ? "" : "s"} after the due date
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="assign-notes">Notes</Label>
            <Textarea
              id="assign-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional — access instructions, special equipment, etc."
              rows={3}
              className="resize-none"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !crewId || !fieldDate}>
              {submitting ? "Assigning…" : "Assign Crew"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
