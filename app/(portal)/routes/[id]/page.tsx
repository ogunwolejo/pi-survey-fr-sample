"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  MapPin,
  Clock,
  AlertTriangle,
  Loader2,
  Users,
  CheckCircle2,
  Radio,
  Pencil,
} from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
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
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";

interface RouteDetail {
  id: string;
  routeDate: string;
  status: string;
  totalDriveTimeMinutes: number | null;
  totalDistanceMeters: number | null;
  directionsPolyline: string | null;
  crew: { id: string; name: string; crewNumber: number } | null;
  routeJobs: Array<{
    id: string;
    sortOrder: number;
    estimatedArrival: string | null;
    legDriveTimeMinutes: number | null;
    siteContactName: string | null;
    siteContactPhone: string | null;
    job: {
      id: string;
      jobNumber: string;
      status: string;
      stakingRequired: boolean;
      specialNotes: string | null;
      isAlta: boolean;
      order: {
        propertyAddressLine1: string;
        propertyCity: string;
        propertyState: string;
        propertyZip: string;
      } | null;
    };
  }>;
}

interface CrewTracking {
  id: string;
  name: string;
  crewNumber: number;
  currentLat: number | null;
  currentLng: number | null;
  gpsUpdatedAt: string | null;
  progress: { completed: number; total: number };
  isIdle: boolean;
  status: "active" | "idle";
}

interface FieldTrackingData {
  crews: CrewTracking[];
  asOf: string;
}

function LiveTrackingBanner({
  crewId,
  routeDate,
}: {
  crewId: string;
  routeDate: string;
}) {
  const [tracking, setTracking] = useState<CrewTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const { joinRoom, on } = useSocket();

  const isToday =
    new Date(routeDate).toDateString() === new Date().toDateString();

  const fetchTracking = useCallback(async () => {
    try {
      const res = await api.get<FieldTrackingData>(
        "/api/dashboard/field-tracking"
      );
      const crew = res.data.crews.find((c) => c.id === crewId) ?? null;
      setTracking(crew);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [crewId]);

  useEffect(() => {
    if (!isToday) {
      setLoading(false);
      return;
    }
    void fetchTracking();
  }, [isToday, fetchTracking]);

  useEffect(() => {
    if (!isToday) return;
    joinRoom("dashboard:field-tracking");
    const off = on("field:crew-update", () => void fetchTracking());
    return () => off();
  }, [isToday, joinRoom, on, fetchTracking]);

  if (!isToday || loading || !tracking) return null;

  const progressPct =
    tracking.progress.total > 0
      ? Math.round(
          (tracking.progress.completed / tracking.progress.total) * 100
        )
      : 0;

  return (
    <div
      className={`rounded-xl border p-4 space-y-3 ${
        tracking.isIdle
          ? "border-yellow-200 bg-yellow-50/50"
          : "border-green-200 bg-green-50/50"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio
            className={`h-4 w-4 ${tracking.isIdle ? "text-yellow-500" : "text-green-500 animate-pulse"}`}
          />
          <span className="text-sm font-semibold">Live Tracking</span>
          <Badge
            variant="outline"
            className={
              tracking.isIdle
                ? "border-yellow-300 text-yellow-600 bg-yellow-50"
                : "border-green-300 text-green-600 bg-green-50"
            }
          >
            {tracking.isIdle ? (
              <>
                <AlertTriangle className="h-3 w-3 mr-1" />
                Idle
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Active
              </>
            )}
          </Badge>
        </div>
        {tracking.gpsUpdatedAt && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Updated{" "}
            {new Date(tracking.gpsUpdatedAt).toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}
      </div>

      {tracking.progress.total > 0 && (
        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>Field Progress</span>
            <span className="font-semibold text-foreground">
              {tracking.progress.completed}/{tracking.progress.total} jobs
              completed
            </span>
          </div>
          <div className="h-2 bg-white/80 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${tracking.isIdle ? "bg-yellow-400" : "bg-green-500"}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {tracking.currentLat !== null && tracking.currentLng !== null && (
        <a
          href={`https://maps.google.com/?q=${tracking.currentLat},${tracking.currentLng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
        >
          <MapPin className="h-3 w-3" />
          View crew location on map
        </a>
      )}
    </div>
  );
}

export default function RouteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [route, setRoute] = useState<RouteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchRoute = useCallback(async () => {
    try {
      const res = await api.get<RouteDetail>(`/api/routes/${params.id}`);
      setRoute(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void fetchRoute();
  }, [fetchRoute]);

  async function handlePublish() {
    setActionLoading(true);
    try {
      await api.post(`/api/routes/${params.id}/publish`);
      await fetchRoute();
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancel(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post(`/api/routes/${params.id}/cancel`, {
        reason: cancelReason,
      });
      router.push("/routes");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading(true);
    try {
      await api.post(`/api/routes/${params.id}/reschedule`, {
        newDate: rescheduleDate,
        reason: rescheduleReason,
      });
      setRescheduleOpen(false);
      await fetchRoute();
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!route) {
    return (
      <div className="text-center py-16">
        <p className="text-sm text-destructive">Route not found</p>
        <Link href="/routes" className="text-sm text-primary mt-2 block">
          ← Back to routes
        </Link>
      </div>
    );
  }

  const isPublishedOrLive =
    route.status === "published" || route.status === "in_progress";

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/routes" className="hover:text-foreground">
          Routes
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">
          {new Date(route.routeDate).toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight">
              {route.crew
                ? `Crew #${route.crew.crewNumber} — ${route.crew.name}`
                : "Unassigned Route"}
            </h1>
            <StatusBadge status={route.status} />
          </div>
          <div className="flex items-center gap-4 mt-1.5 text-sm text-muted-foreground">
            {route.totalDriveTimeMinutes !== null && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {route.totalDriveTimeMinutes}m drive
              </span>
            )}
            {route.totalDistanceMeters !== null && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {(route.totalDistanceMeters / 1609.34).toFixed(1)} mi
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {route.routeJobs.length} jobs
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {route.status === "draft" && (
            <>
              <Button
                onClick={() => void handlePublish()}
                disabled={actionLoading}
              >
                {actionLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                Publish Route
              </Button>
              <Button
                variant="outline"
                onClick={() => setRescheduleOpen(true)}
              >
                Reschedule
              </Button>
            </>
          )}
          {(route.status === "draft" || route.status === "published") && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push(`/routes?editRouteId=${route.id}`)
                }
              >
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                Edit Route
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setCancelOpen(true)}
              >
                Cancel Route
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Live field tracking banner (shows only for in-progress routes on today's date) */}
      {route.status === "in_progress" && route.crew && (
        <LiveTrackingBanner
          crewId={route.crew.id}
          routeDate={route.routeDate}
        />
      )}

      {/* Job list */}
      <div className="space-y-2">
        {route.routeJobs.map((rj) => {
          const job = rj.job;
          const address = job.order
            ? `${job.order.propertyAddressLine1}, ${job.order.propertyCity}, ${job.order.propertyState} ${job.order.propertyZip}`
            : "No address";

          return (
            <div
              key={rj.id}
              className="flex items-start gap-3 p-4 bg-card border border-border rounded-lg"
            >
              <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 shrink-0 mt-0.5">
                <span className="text-xs font-bold text-primary">
                  {rj.sortOrder + 1}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/jobs/${job.id}`}
                    className="font-mono font-bold text-sm text-primary hover:underline"
                  >
                    {job.jobNumber}
                  </Link>
                  <StatusBadge status={job.status} />
                  {job.isAlta && (
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-1 text-purple-600 border-purple-300"
                    >
                      ALTA
                    </Badge>
                  )}
                  {job.stakingRequired && (
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-1 text-orange-600 border-orange-300"
                    >
                      STAKING
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5 truncate">
                  {address}
                </p>
                {job.specialNotes && (
                  <p className="text-xs text-amber-700 mt-1">
                    {job.specialNotes}
                  </p>
                )}
                {rj.siteContactName && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Contact: {rj.siteContactName}
                    {rj.siteContactPhone && ` · ${rj.siteContactPhone}`}
                  </p>
                )}
              </div>
              {rj.legDriveTimeMinutes !== null && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                  <Clock className="h-3 w-3" />
                  {rj.legDriveTimeMinutes}m
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Cancel dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Cancel Route
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => void handleCancel(e)}
            className="space-y-4 mt-2"
          >
            <p className="text-sm text-muted-foreground">
              This will unassign all {route.routeJobs.length} jobs and return
              them to the pending pool.
            </p>
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Textarea
                required
                placeholder="Weather delay, crew unavailable…"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelOpen(false)}
              >
                Keep Route
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={actionLoading || !cancelReason.trim()}
              >
                {actionLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                Cancel Route
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule dialog */}
      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Route</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => void handleReschedule(e)}
            className="space-y-4 mt-2"
          >
            <div className="space-y-1.5">
              <Label htmlFor="reschedule-date">New Date</Label>
              <Input
                id="reschedule-date"
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Reason</Label>
              <Textarea
                required
                placeholder="Weather delay, crew change…"
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRescheduleOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={actionLoading}>
                {actionLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                )}
                Reschedule
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
