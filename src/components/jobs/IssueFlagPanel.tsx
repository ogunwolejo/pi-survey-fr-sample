"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, CheckCircle2, Flag, Loader2, X, ChevronDown, ChevronUp } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import { Label } from "@/src/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";

const CATEGORIES = [
  { value: "measurement_discrepancy", label: "Measurement Discrepancy" },
  { value: "access_issue", label: "Site Access Issue" },
  { value: "missing_documentation", label: "Missing Documentation" },
  { value: "boundary_dispute", label: "Boundary Dispute" },
  { value: "equipment_issue", label: "Equipment Issue" },
  { value: "data_quality", label: "Data Quality" },
  { value: "other", label: "Other" },
];

const SEVERITIES = [
  { value: "low", label: "Low", color: "text-blue-600 bg-blue-50 border-blue-200" },
  { value: "medium", label: "Medium", color: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  { value: "high", label: "High", color: "text-orange-600 bg-orange-50 border-orange-200" },
  { value: "critical", label: "Critical", color: "text-red-600 bg-red-50 border-red-200" },
];

const STATUSES = {
  open: { label: "Open", color: "text-red-600 bg-red-50 border-red-200" },
  resolved: { label: "Resolved", color: "text-green-600 bg-green-50 border-green-200" },
};

interface IssueFlag {
  id: string;
  category: string;
  severity: string;
  status: string;
  description: string;
  raisedAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  raisedBy: { id: string; name: string };
  resolvedBy: { id: string; name: string } | null;
}

interface IssueFlagPanelProps {
  jobId: string;
  userRole?: string;
  onFlagsChanged?: (openCriticalCount: number) => void;
}

export function IssueFlagPanel({ jobId, userRole, onFlagsChanged }: IssueFlagPanelProps) {
  const [flags, setFlags] = useState<IssueFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [raiseOpen, setRaiseOpen] = useState(false);
  const [resolveFlag, setResolveFlag] = useState<IssueFlag | null>(null);
  const [form, setForm] = useState({ category: "", severity: "medium", description: "" });
  const [resolutionNote, setResolutionNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResolved, setShowResolved] = useState(false);

  const canManage =
    userRole === "office_manager" ||
    userRole === "pls_reviewer" ||
    userRole === "pls_assistant" ||
    userRole === "drafter" ||
    userRole === "admin" ||
    userRole === "super_admin";

  const fetchFlags = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<IssueFlag[]>(`/api/jobs/${jobId}/flags`);
      setFlags(res.data);
      const openCritical = res.data.filter(
        (f) => f.status === "open" && f.severity === "critical"
      ).length;
      onFlagsChanged?.(openCritical);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [jobId, onFlagsChanged]);

  useEffect(() => { void fetchFlags(); }, [fetchFlags]);

  async function handleRaise(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/flags`, form);
      setRaiseOpen(false);
      setForm({ category: "", severity: "medium", description: "" });
      await fetchFlags();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to raise flag");
    } finally {
      setSaving(false);
    }
  }

  async function handleResolve(e: React.FormEvent) {
    e.preventDefault();
    if (!resolveFlag) return;
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/flags/${resolveFlag.id}/resolve`, { resolutionNote });
      setResolveFlag(null);
      setResolutionNote("");
      await fetchFlags();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve flag");
    } finally {
      setSaving(false);
    }
  }

  const openFlags = flags.filter((f) => f.status === "open");
  const resolvedFlags = flags.filter((f) => f.status === "resolved");
  const hasCritical = openFlags.some((f) => f.severity === "critical");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Issue Flags</h3>
          {openFlags.length > 0 && (
            <Badge
              variant="outline"
              className={`text-xs ${hasCritical ? "border-red-400 text-red-600 bg-red-50" : "border-yellow-400 text-yellow-600"}`}
            >
              {openFlags.length} open{hasCritical ? " — CRITICAL" : ""}
            </Badge>
          )}
        </div>
        {canManage && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={() => { setRaiseOpen(true); setError(null); }}
          >
            <Flag className="h-3 w-3 mr-1" />
            Raise Flag
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      ) : flags.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm text-muted-foreground">No issue flags</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Open flags */}
          {openFlags.length > 0 && (
            <div className="space-y-2">
              {openFlags.map((flag) => (
                <FlagRow
                  key={flag.id}
                  flag={flag}
                  canManage={canManage}
                  onResolve={() => { setResolveFlag(flag); setResolutionNote(""); setError(null); }}
                />
              ))}
            </div>
          )}

          {/* Resolved toggle */}
          {resolvedFlags.length > 0 && (
            <div>
              <button
                type="button"
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setShowResolved(!showResolved)}
              >
                {showResolved ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {resolvedFlags.length} resolved flag{resolvedFlags.length !== 1 ? "s" : ""}
              </button>
              {showResolved && (
                <div className="space-y-2 mt-2 opacity-70">
                  {resolvedFlags.map((flag) => (
                    <FlagRow key={flag.id} flag={flag} canManage={false} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Raise Flag dialog */}
      <Dialog open={raiseOpen} onOpenChange={setRaiseOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Raise Issue Flag
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleRaise(e)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Category <span className="text-destructive">*</span></Label>
              <Select
                required
                value={form.category}
                onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category…" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select
                value={form.severity}
                onValueChange={(v) => setForm((f) => ({ ...f, severity: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Description <span className="text-destructive">*</span></Label>
              <Textarea
                required
                placeholder="Describe the issue in detail…"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRaiseOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={saving || !form.category || !form.description.trim()}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Raise Flag
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Resolve dialog */}
      <Dialog open={!!resolveFlag} onOpenChange={(o) => !o && setResolveFlag(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Resolve Flag
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleResolve(e)} className="space-y-4 mt-2">
            {resolveFlag && (
              <div className="bg-muted/40 rounded-lg p-3 text-sm">
                <p className="font-medium">{CATEGORIES.find((c) => c.value === resolveFlag.category)?.label ?? resolveFlag.category}</p>
                <p className="text-muted-foreground mt-0.5">{resolveFlag.description}</p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Resolution Note <span className="text-destructive">*</span></Label>
              <Textarea
                required
                placeholder="How was this issue resolved?"
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                rows={3}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setResolveFlag(null)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700" disabled={saving || !resolutionNote.trim()}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Mark Resolved
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FlagRow({
  flag,
  canManage,
  onResolve,
}: {
  flag: IssueFlag;
  canManage: boolean;
  onResolve?: () => void;
}) {
  const severity = SEVERITIES.find((s) => s.value === flag.severity);
  const status = STATUSES[flag.status as keyof typeof STATUSES];
  const category = CATEGORIES.find((c) => c.value === flag.category)?.label ?? flag.category;

  return (
    <div
      className={`rounded-lg border p-3 space-y-2 ${
        flag.status === "open" && flag.severity === "critical"
          ? "border-red-300 bg-red-50/50"
          : "border-border bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-sm font-medium">{category}</span>
          {severity && (
            <Badge variant="outline" className={`text-[10px] py-0 px-1.5 ${severity.color}`}>
              {severity.label}
            </Badge>
          )}
          {status && (
            <Badge variant="outline" className={`text-[10px] py-0 px-1.5 ${status.color}`}>
              {status.label}
            </Badge>
          )}
        </div>
        {canManage && flag.status === "open" && (
          <Button size="sm" variant="ghost" className="h-6 text-xs text-green-600 hover:text-green-700 hover:bg-green-50 shrink-0" onClick={onResolve}>
            <X className="h-3 w-3 mr-0.5" />
            Resolve
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{flag.description}</p>
      {flag.resolutionNote && (
        <div className="bg-green-50 border border-green-200 rounded px-2.5 py-1.5">
          <p className="text-xs font-medium text-green-700">Resolution: {flag.resolutionNote}</p>
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        Raised by {flag.raisedBy.name} · {new Date(flag.raisedAt).toLocaleDateString()}
        {flag.resolvedBy && ` · Resolved by ${flag.resolvedBy.name}`}
      </p>
    </div>
  );
}
