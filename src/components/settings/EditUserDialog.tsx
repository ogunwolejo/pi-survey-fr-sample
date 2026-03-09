"use client";

import { useState, useEffect } from "react";
import { Loader2, UserCog } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { ROLE_LABELS, TEAM_OPTIONS, PLATFORM_OPTIONS } from "@/src/lib/role-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Switch } from "@/src/components/ui/switch";

interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  team?: string;
  platformAccess: string;
  active: boolean;
  crewId?: string | null;
  crewName?: string | null;
}

interface EditForm {
  name: string;
  role: string;
  team: string;
  platform_access: string;
  is_active: boolean;
}

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AppUser | null;
  currentUserRole: string;
  currentUserId: string;
  onSuccess: () => void;
}

export function EditUserDialog({
  open,
  onOpenChange,
  user,
  currentUserRole: _currentUserRole,
  currentUserId,
  onSuccess,
}: EditUserDialogProps) {
  const [form, setForm] = useState<EditForm>({
    name: "",
    role: "field_crew",
    team: "residential",
    platform_access: "web",
    is_active: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name,
        role: user.role,
        team: user.team ?? "residential",
        platform_access: user.platformAccess,
        is_active: user.active,
      });
      setError(null);
    }
  }, [user]);

  const handleClose = (val: boolean) => {
    if (!val) setError(null);
    onOpenChange(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      await api.put(`/api/users/${user.id}`, form);
      onSuccess();
      handleClose(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setLoading(false);
    }
  };

  const isSelf = user?.id === currentUserId;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" />
            Edit Team Member
          </DialogTitle>
        </DialogHeader>

        {user && (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {/* Email — read-only */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Email Address</Label>
              <p className="text-sm font-medium text-foreground bg-muted/40 border border-border rounded-lg px-3 py-2">
                {user.email}
              </p>
            </div>

            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input
                id="edit-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Role */}
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) => setForm((f) => ({ ...f, role: v }))}
                  disabled={isSelf}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isSelf && (
                  <p className="text-xs text-muted-foreground">Cannot change own role</p>
                )}
              </div>

              {/* Platform */}
              <div className="space-y-1.5">
                <Label>Platform</Label>
                <Select
                  value={form.platform_access}
                  onValueChange={(v) => setForm((f) => ({ ...f, platform_access: v }))}
                  disabled={!!user?.crewId}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORM_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {user?.crewId && (
                  <p className="text-xs text-muted-foreground">
                    Locked to Mobile while assigned to {user.crewName ?? "a crew"}
                  </p>
                )}
              </div>
            </div>

            {/* Team */}
            <div className="space-y-1.5">
              <Label>Team</Label>
              <Select
                value={form.team}
                onValueChange={(v) => setForm((f) => ({ ...f, team: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TEAM_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Active status */}
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">Active</p>
                <p className="text-xs text-muted-foreground">User can log in to the portal</p>
              </div>
              <Switch
                checked={form.is_active}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, is_active: checked }))}
              />
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loading ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
