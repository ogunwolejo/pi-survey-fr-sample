"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Users,
  AlertTriangle,
  FileText,
  Plus,
  ChevronRight,
  MessageSquare,
  Route,
  RefreshCw,
  DollarSign,
} from "lucide-react";

import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { JobStatus } from "@/src/enums/job-status";
import { CrewAssignmentModal } from "@/src/components/jobs/CrewAssignmentModal";
import { OrderReferenceCard } from "@/src/components/jobs/OrderReferenceCard";
import { FileManagementSection } from "@/src/components/jobs/FileManagementSection";
import { EntityChat } from "@/src/components/chat/EntityChat";
import { IssueFlagPanel } from "@/src/components/jobs/IssueFlagPanel";
import { JobPaymentSection } from "@/src/components/payments/JobPaymentSection";
import { api, ApiClientError } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { useCurrentUser } from "@/src/hooks/useCurrentUser";
import { Button } from "@/src/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Textarea } from "@/src/components/ui/textarea";
import { Badge } from "@/src/components/ui/badge";

interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

interface Order {
  id: string;
  orderNumber: string;
  propertyAddressLine1: string;
  propertyAddressLine2?: string;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  dueDate: string;
  dropDeadDate: string | null;
  surveyType: string;
  isRush: boolean;
  client: Client;
  quote?: { id: string; quoteNumber: string; status: string } | null;
}

interface Crew {
  id: string;
  name: string;
}

interface StakingRequest {
  id: string;
  status: string;
  requestedAt: string;
  respondedAt: string | null;
  timeoutAt: string;
  notes: string | null;
  requestedByUser: { id: string; name: string; email: string };
  respondedByUser?: { id: string; name: string; email: string } | null;
}

interface Document {
  id: string;
  filename: string;
  documentType: string;
  fileSize: string;
  uploadedAt: string;
  mimeType: string | null;
  fileCategory: string | null;
  downloadUrl?: string;
  uploadedByUser: { id: string; name: string } | null;
}

interface Job {
  id: string;
  jobNumber: string;
  status: string;
  team: string;
  fieldDate: string | null;
  stakingRequired: boolean;
  orderId: string;
  assignedCrewId: string | null;
  assignedCrew: Crew | null;
  order: Order | null;
  stakingRequests: StakingRequest[];
  documentMetadata?: Document[];
}

const JOB_STATUS_TRANSITIONS: Record<string, { label: string; next: string; variant?: "default" | "destructive" | "outline" }[]> = {
  [JobStatus.UNASSIGNED]: [{ label: "Assign Crew", next: "assign", variant: "default" }],
  [JobStatus.ASSIGNED]: [{ label: "Start Field Work", next: JobStatus.IN_PROGRESS, variant: "default" }],
  [JobStatus.IN_PROGRESS]: [{ label: "Mark Field Complete", next: JobStatus.FIELD_COMPLETE, variant: "default" }],
  [JobStatus.FIELD_COMPLETE]: [{ label: "Ready for Drafting", next: JobStatus.READY_FOR_DRAFTING, variant: "default" }],
  [JobStatus.READY_FOR_DRAFTING]: [{ label: "Start Drafting", next: JobStatus.DRAFTING, variant: "default" }],
  [JobStatus.DRAFTING]: [{ label: "Mark Drafted", next: JobStatus.DRAFTED, variant: "default" }],
  [JobStatus.DRAFTED]: [{ label: "Send to PLS Review", next: JobStatus.PLS_REVIEW, variant: "default" }],
  [JobStatus.PLS_REVIEW]: [
    { label: "Approve — Ready for Delivery", next: JobStatus.READY_FOR_DELIVERY, variant: "default" },
    { label: "Request Corrections", next: JobStatus.AWAITING_CORRECTIONS, variant: "outline" },
  ],
  [JobStatus.AWAITING_CORRECTIONS]: [{ label: "Back to Drafting", next: JobStatus.DRAFTING, variant: "default" }],
  [JobStatus.READY_FOR_DELIVERY]: [{ label: "Mark Complete", next: JobStatus.COMPLETE, variant: "default" }],
  [JobStatus.COMPLETE]: [],
};

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StakingBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-50 text-yellow-700 border-yellow-200",
    in_progress: "bg-blue-50 text-blue-700 border-blue-200",
    completed: "bg-green-50 text-green-700 border-green-200",
    timed_out: "bg-zinc-100 text-zinc-500 border-zinc-200",
  };
  const labels: Record<string, string> = {
    pending: "Pending",
    in_progress: "In Progress",
    completed: "Completed",
    timed_out: "Timed Out",
  };
  return (
    <Badge
      variant="outline"
      className={`text-xs font-medium ${colors[status] ?? "bg-zinc-100 text-zinc-500 border-zinc-200"}`}
    >
      {labels[status] ?? status}
    </Badge>
  );
}

export default function JobDetailPage() {
  return (
    <Suspense>
      <JobDetailContent />
    </Suspense>
  );
}

function JobDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const jobId = params.id;
  const currentUser = useCurrentUser();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [stakingNotes, setStakingNotes] = useState("");
  const [stakingSubmitting, setStakingSubmitting] = useState(false);
  const [stakingError, setStakingError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") ?? "staking");

  const { joinRoom, on } = useSocket();

  const fetchJob = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    setError(null);
    try {
      const [jobRes, filesRes] = await Promise.all([
        api.get<Job>(`/api/jobs/${jobId}`),
        api.get<Document[]>(`/api/jobs/${jobId}/files`).catch(() => ({ data: [] })),
      ]);
      setJob({ ...jobRes.data, documentMetadata: filesRes.data });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load job");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    void fetchJob();
  }, [fetchJob]);

  useEffect(() => {
    if (!jobId) return;
    joinRoom(`job:${jobId}`);
    const offUpdated = on<{ jobId: string }>("job:updated", () => void fetchJob());
    const offStatusChanged = on<{ jobId: string }>("job:status-changed", () => void fetchJob());
    const offStaking = on<{ requestId: string }>("staking:new", () => void fetchJob());
    const offResponded = on<{ requestId: string }>("staking:responded", () => void fetchJob());
    return () => {
      offUpdated();
      offStatusChanged();
      offStaking();
      offResponded();
    };
  }, [jobId, joinRoom, on, fetchJob]);

  // Post-field pipeline statuses use the new /transition endpoint (with flag checks + notifications)
  const PIPELINE_STATUSES = new Set([
    "field_complete", "ready_for_drafting", "drafting", "drafted",
    "pls_review", "awaiting_corrections", "ready_for_delivery", "complete",
  ]);

  async function handleTransition(toStatus: string) {
    if (!job) return;
    setTransitioning(true);
    setError(null);
    try {
      const isPipeline = PIPELINE_STATUSES.has(toStatus) || PIPELINE_STATUSES.has(job.status);
      if (isPipeline) {
        await api.post(`/api/jobs/${job.id}/transition`, {
          toStatus,
          ...(statusNote.trim() ? { notes: statusNote.trim() } : {}),
        });
      } else {
        await api.put(`/api/jobs/${job.id}/status`, {
          status: toStatus,
          ...(statusNote.trim() ? { notes: statusNote.trim() } : {}),
        });
      }
      setStatusNote("");
      await fetchJob();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update status");
    } finally {
      setTransitioning(false);
    }
  }

  async function handleStakingRequest() {
    if (!job) return;
    setStakingSubmitting(true);
    setStakingError(null);
    try {
      await api.post(`/api/jobs/${job.id}/staking`, {
        ...(stakingNotes.trim() ? { notes: stakingNotes.trim() } : {}),
      });
      setStakingNotes("");
      await fetchJob();
    } catch (err) {
      setStakingError(
        err instanceof ApiClientError ? err.message : "Failed to create staking request"
      );
    } finally {
      setStakingSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded bg-muted" />
        <div className="h-4 w-96 rounded bg-muted" />
        <div className="h-64 rounded-lg bg-muted" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error ?? "Job not found"}
        </div>
      </div>
    );
  }

  const actions = JOB_STATUS_TRANSITIONS[job.status] ?? [];
  const order = job.order;

  return (
    <div className="flex gap-0 min-h-[calc(100vh-4rem)]">
      {/* ── Main Content Column ── */}
      <div className="flex-1 min-w-0 space-y-6 pb-10 px-0">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/jobs" className="hover:text-foreground transition-colors">
          Jobs
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">{job.jobNumber}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground tracking-tight font-mono">
              {job.jobNumber}
            </h1>
            <StatusBadge status={job.status} />
            {job.stakingRequired && (
              <Badge
                variant="outline"
                className="text-xs font-bold tracking-wide text-orange-600 bg-orange-50 border-orange-200"
              >
                STAKING REQ.
              </Badge>
            )}
            {order?.isRush && (
              <Badge
                variant="outline"
                className="text-xs font-bold tracking-wide text-destructive bg-destructive/10 border-destructive/30"
              >
                RUSH
              </Badge>
            )}
          </div>
          {order && (
            <p className="text-muted-foreground text-sm mt-1">
              {order.propertyAddressLine1}, {order.propertyCity}, {order.propertyState}{" "}
              {order.propertyZip}
            </p>
          )}
        </div>

        {job.status === JobStatus.ASSIGNED && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAssignOpen(true)}
            >
              <RefreshCw className="h-4 w-4 mr-1.5" />
              Re-assign
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/routes?jobId=${job.id}`)}
            >
              <Route className="h-4 w-4 mr-1.5" />
              Add to Route
            </Button>
          </div>
        )}
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Order info */}
        {order ? (
          <OrderReferenceCard
            order={{ ...order, status: undefined }}
            userRole={currentUser?.role ?? "field_crew"}
          />
        ) : (
          <div className="bg-card border border-border rounded-lg p-4">
            <span className="text-muted-foreground text-sm">No order linked</span>
          </div>
        )}

        {/* Crew */}
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Field Crew
          </p>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">
              {job.assignedCrew?.name ?? (
                <span className="text-muted-foreground italic">Unassigned</span>
              )}
            </span>
          </div>
        </div>

        {/* Field Date */}
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Field Date
          </p>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{formatDate(job.fieldDate)}</span>
          </div>
        </div>

        {/* Due Date */}
        {order?.dueDate && (
          <div className="bg-card border border-border rounded-lg p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Due Date
            </p>
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`h-4 w-4 ${
                  new Date(order.dueDate) < new Date()
                    ? "text-destructive"
                    : "text-muted-foreground"
                }`}
              />
              <span
                className={`text-sm ${
                  new Date(order.dueDate) < new Date()
                    ? "font-medium text-destructive"
                    : ""
                }`}
              >
                {formatDate(order.dueDate)}
              </span>
            </div>
          </div>
        )}

        {/* Client */}
        {order?.client && (
          <div className="bg-card border border-border rounded-lg p-4 space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Client
            </p>
            <p className="text-sm font-medium capitalize">
              {order.client.firstName} {order.client.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{order.client.email}</p>
          </div>
        )}

        {/* Team */}
        <div className="bg-card border border-border rounded-lg p-4 space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Team
          </p>
          <span className="text-sm font-medium capitalize">{job.team}</span>
        </div>
      </div>

      {/* Status actions */}
      {(actions.length > 0 || job.status === JobStatus.UNASSIGNED) && (
        <div className="bg-card border border-border rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Actions</h3>

          {job.status !== JobStatus.UNASSIGNED && (
            <div className="space-y-1.5">
              <label
                htmlFor="status-note"
                className="text-xs font-medium text-muted-foreground"
              >
                Notes (optional)
              </label>
              <Textarea
                id="status-note"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Add a note for this status change…"
                rows={2}
                className="resize-none text-sm"
              />
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {job.status === JobStatus.UNASSIGNED ? (
              <Button onClick={() => setAssignOpen(true)} disabled={transitioning}>
                <Users className="h-4 w-4 mr-1.5" />
                Assign Crew
              </Button>
            ) : (
              actions.map((action) => (
                <Button
                  key={action.next}
                  variant={action.variant ?? "default"}
                  onClick={() => void handleTransition(action.next)}
                  disabled={transitioning}
                >
                  {transitioning ? "Updating…" : action.label}
                </Button>
              ))
            )}
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-4 w-full sm:w-auto sm:inline-grid">
          <TabsTrigger value="staking" className="gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Staking
            {job.stakingRequests.filter((r) => r.status === "pending").length > 0 && (
              <span className="ml-0.5 text-[10px] font-bold bg-orange-500 text-white rounded-full px-1.5">
                {job.stakingRequests.filter((r) => r.status === "pending").length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-1.5">
            <DollarSign className="h-3.5 w-3.5" />
            Payments
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="flags" className="gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Flags
          </TabsTrigger>
        </TabsList>

        {/* Staking Requests tab */}
        <TabsContent value="staking" className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Staking Requests</h3>
          </div>

          {/* Create new request */}
          <div className="bg-muted/40 border border-border rounded-lg p-4 space-y-3">
            <p className="text-sm font-medium text-foreground">New Staking Request</p>
            <Textarea
              value={stakingNotes}
              onChange={(e) => setStakingNotes(e.target.value)}
              placeholder="Describe the staking needed (optional)…"
              rows={2}
              className="resize-none text-sm"
            />
            {stakingError && (
              <p className="text-sm text-destructive">{stakingError}</p>
            )}
            <Button
              size="sm"
              onClick={() => void handleStakingRequest()}
              disabled={stakingSubmitting}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              {stakingSubmitting ? "Submitting…" : "Submit Request"}
            </Button>
          </div>

          {/* Existing requests */}
          {job.stakingRequests.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No staking requests yet.
            </p>
          ) : (
            <div className="space-y-2">
              {job.stakingRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-card border border-border rounded-lg p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium text-foreground">
                        Requested by {req.requestedByUser.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(req.requestedAt)} · Timeout{" "}
                        {formatDate(req.timeoutAt)}
                      </p>
                    </div>
                    <StakingBadge status={req.status} />
                  </div>
                  {req.notes && (
                    <p className="text-sm text-muted-foreground border-l-2 border-border pl-3">
                      {req.notes}
                    </p>
                  )}
                  {req.respondedByUser && (
                    <p className="text-xs text-muted-foreground">
                      Responded by {req.respondedByUser.name} ·{" "}
                      {req.respondedAt ? formatDate(req.respondedAt) : "—"}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Payments tab */}
        <TabsContent value="payments" className="space-y-4 pt-2">
          <JobPaymentSection jobId={job.id} />
        </TabsContent>

        {/* Documents tab */}
        <TabsContent value="documents" className="space-y-4 pt-2">
          <FileManagementSection
            jobId={job.id}
            files={(job.documentMetadata ?? []) as Parameters<typeof FileManagementSection>[0]["files"]}
            onFilesChange={() => void fetchJob()}
          />
        </TabsContent>

        {/* Issue Flags tab */}
        <TabsContent value="flags" className="space-y-4 pt-2">
          <IssueFlagPanel
            jobId={job.id}
            userRole={currentUser?.role}
          />
        </TabsContent>
      </Tabs>

      {/* Crew Assignment Modal */}
      <CrewAssignmentModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        jobId={job.id}
        jobNumber={job.jobNumber}
        dueDate={order?.dueDate}
        onSuccess={() => void fetchJob()}
      />
      </div>

      {/* ── Activity + Chat Sidebar (Desktop) ── */}
      <div className="hidden xl:flex flex-col w-[380px] shrink-0 border-l border-border sticky top-0 self-start h-[calc(100vh-4rem)] ml-6">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold text-foreground text-sm">Team Chat</h2>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <EntityChat entityType="job" entityId={job.id} currentUserId={currentUser?.userId} />
        </div>
      </div>

      {/* Mobile / smaller screens: floating chat bubble */}
      <MobileActivityPanel jobId={job.id} currentUserId={currentUser?.userId} />
    </div>
  );
}

function MobileActivityPanel({ jobId, currentUserId }: { jobId: string; currentUserId?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="xl:hidden fixed bottom-4 right-4 z-40">
      {open && (
        <div className="absolute bottom-14 right-0 w-[min(380px,calc(100vw-2rem))] h-[500px] border border-border rounded-lg bg-card shadow-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <h2 className="font-semibold text-foreground text-sm">Team Chat</h2>
            </div>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground text-lg leading-none"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <EntityChat entityType="job" entityId={jobId} currentUserId={currentUserId} />
          </div>
        </div>
      )}
      <Button
        size="icon"
        className="h-12 w-12 rounded-full shadow-lg"
        onClick={() => setOpen((prev) => !prev)}
      >
        <MessageSquare className="h-5 w-5" />
      </Button>
    </div>
  );
}
