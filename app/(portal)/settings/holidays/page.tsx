"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, Loader2, CalendarDays } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Badge } from "@/src/components/ui/badge";

interface Holiday {
  id: string;
  date: string;
  name: string;
  recurring: boolean;
  createdAt: string;
}

const CURRENT_YEAR = new Date().getFullYear();

export default function HolidaysPage() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ date: "", name: "", recurring: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<Holiday[]>(`/api/holidays?year=${year}`);
      setHolidays(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { void fetchHolidays(); }, [fetchHolidays]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post("/api/holidays", form);
      setAddOpen(false);
      setForm({ date: "", name: "", recurring: false });
      await fetchHolidays();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add holiday");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remove this holiday?")) return;
    try {
      await api.delete(`/api/holidays/${id}`);
      await fetchHolidays();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Holiday Calendar</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage holidays that affect internal due date calculations (3 business days before closing).
        </p>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            className="px-2 py-1 rounded border border-border text-sm hover:bg-muted"
          >
            ←
          </button>
          <span className="font-semibold text-sm w-16 text-center">{year}</span>
          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            className="px-2 py-1 rounded border border-border text-sm hover:bg-muted"
          >
            →
          </button>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" />
          Add Holiday
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : holidays.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <CalendarDays className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
          <p className="text-sm text-muted-foreground">No holidays for {year}.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {holidays.map((holiday) => (
            <div
              key={holiday.id}
              className="flex items-center justify-between bg-card border border-border rounded-lg px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
                <div>
                  <p className="font-medium text-sm">{holiday.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(holiday.date).toLocaleDateString(undefined, {
                      weekday: "short",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                {holiday.recurring && (
                  <Badge variant="secondary" className="text-xs">Recurring</Badge>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(holiday.id)}
                className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                title="Remove holiday"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Holiday</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="holiday-name">Name</Label>
              <Input
                id="holiday-name"
                placeholder="Christmas Day"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="holiday-date">Date</Label>
              <Input
                id="holiday-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-3">
              <Switch
                id="holiday-recurring"
                checked={form.recurring}
                onCheckedChange={(v) => setForm((f) => ({ ...f, recurring: v }))}
              />
              <Label htmlFor="holiday-recurring" className="cursor-pointer">
                Recurring annually
              </Label>
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded px-3 py-2">{error}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
                Add Holiday
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
