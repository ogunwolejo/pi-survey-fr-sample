"use client";

import { useState } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";

const FLAG_CATEGORIES = [
  { value: "site_access", label: "Site Access" },
  { value: "boundary_dispute", label: "Boundary Dispute" },
  { value: "missing_documents", label: "Missing Documents" },
  { value: "client_request", label: "Client Request" },
  { value: "weather", label: "Weather" },
  { value: "equipment", label: "Equipment" },
  { value: "other", label: "Other" },
] as const;

export interface RaiseFlagPayload {
  category: string;
  severity: "critical" | "informational";
  description: string;
}

export interface ResolveFlagPayload {
  resolutionNote: string;
}

interface IssueFlagRaiseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string;
  onFlagRaised?: () => void;
}

export function IssueFlagRaiseDialog({ open, onOpenChange, jobId, onFlagRaised }: IssueFlagRaiseDialogProps) {
  const [category, setCategory] = useState("other");
  const [severity, setSeverity] = useState<"critical" | "informational">("informational");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/flags`, { category, severity, description: description.trim() });
      setDescription("");
      setCategory("other");
      setSeverity("informational");
      onOpenChange(false);
      onFlagRaised?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to raise flag");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            Raise Issue Flag
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <Label className="text-sm font-medium">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FLAG_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-medium">Severity</Label>
            <div className="flex gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setSeverity("informational")}
                className={`flex-1 text-sm py-2 px-3 rounded-md border transition-colors ${
                  severity === "informational"
                    ? "border-blue-400 bg-blue-50 text-blue-700"
                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                Informational
              </button>
              <button
                type="button"
                onClick={() => setSeverity("critical")}
                className={`flex-1 text-sm py-2 px-3 rounded-md border transition-colors ${
                  severity === "critical"
                    ? "border-red-400 bg-red-50 text-red-700"
                    : "border-border bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                Critical
              </button>
            </div>
            {severity === "critical" && (
              <p className="text-xs text-red-600 mt-1">
                Critical flags will block status advancement until resolved.
              </p>
            )}
          </div>

          <div>
            <Label className="text-sm font-medium">Description <span className="text-destructive">*</span></Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue in detail…"
              rows={3}
              required
              className="mt-1.5"
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !description.trim()}>
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Raise Flag"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface IssueFlagResolveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string;
  flagId: string;
  onFlagResolved?: () => void;
}

export function IssueFlagResolveDialog({ open, onOpenChange, jobId, flagId, onFlagResolved }: IssueFlagResolveDialogProps) {
  const [resolutionNote, setResolutionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!resolutionNote.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/flags/${flagId}/resolve`, { resolutionNote: resolutionNote.trim() });
      setResolutionNote("");
      onOpenChange(false);
      onFlagResolved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve flag");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Resolve Flag</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <Label className="text-sm font-medium">Resolution Note <span className="text-destructive">*</span></Label>
            <Textarea
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Describe how this issue was resolved…"
              rows={3}
              required
              className="mt-1.5"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !resolutionNote.trim()}>
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Mark Resolved"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
