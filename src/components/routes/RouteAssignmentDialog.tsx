"use client";

import { useState, useEffect } from "react";
import { Loader2, Clock, MapPin } from "lucide-react";
import { api } from "@/src/lib/api-client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
interface DirectionsResult {
  totalDriveTimeMinutes: number;
  totalDistanceMeters: number;
  polyline: string | null;
  legs: Array<{ durationSeconds: number; distanceMeters: number }>;
}

interface Crew {
  id: string;
  name: string;
  crewNumber: number;
}

interface RouteAssignmentDialogProps {
  open: boolean;
  jobCount: number;
  directions: DirectionsResult | null;
  onClose: () => void;
  onConfirm: (crewId: string, routeDate: string) => Promise<void>;
}

export function RouteAssignmentDialog({
  open,
  jobCount,
  directions,
  onClose,
  onConfirm,
}: RouteAssignmentDialogProps) {
  const [crews, setCrews] = useState<Crew[]>([]);
  const [crewId, setCrewId] = useState("");
  const [routeDate, setRouteDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0]!;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    api.get<Crew[]>("/api/crews?active=true&limit=100").then((res) => {
      setCrews(res.data);
    }).catch(() => { /* ignore */ });
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!crewId || !routeDate) return;
    setSaving(true);
    setError(null);
    try {
      await onConfirm(crewId, routeDate);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create route");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Route</DialogTitle>
        </DialogHeader>

        {/* Summary */}
        <div className="flex items-center gap-4 py-3 px-4 bg-muted/50 rounded-lg text-sm">
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground">{jobCount}</span> jobs
          </span>
          {directions && (
            <>
              <div className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                <span>{directions.totalDriveTimeMinutes}m drive</span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                <span>{(directions.totalDistanceMeters / 1609.34).toFixed(1)} mi</span>
              </div>
            </>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 mt-1">
          <div className="space-y-1.5">
            <Label htmlFor="route-crew">Crew</Label>
            <Select value={crewId} onValueChange={setCrewId} required>
              <SelectTrigger id="route-crew">
                <SelectValue placeholder="Select crew…" />
              </SelectTrigger>
              <SelectContent>
                {crews.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    Crew #{c.crewNumber} — {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="route-date">Date</Label>
            <Input
              id="route-date"
              type="date"
              required
              value={routeDate}
              onChange={(e) => setRouteDate(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive bg-destructive/10 rounded px-3 py-2">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !crewId}>
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Create Route
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
