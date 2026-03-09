"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Settings2,
  CalendarDays,
  Pencil,
  Trash2,
  Plus,
  Check,
  X,
  Loader2,
  ShieldAlert,
  RefreshCw,
  UserPlus,
  ToggleLeft,
  ToggleRight,
  Users,
} from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useDashboard } from "@/src/hooks/useDashboard";
import { canEditUser, ROLE_LABELS, TEAM_OPTIONS } from "@/src/lib/role-utils";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Switch } from "@/src/components/ui/switch";
import { DataTable } from "@/src/components/shared/DataTable";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { InviteUserDialog } from "@/src/components/settings/InviteUserDialog";
import { EditUserDialog } from "@/src/components/settings/EditUserDialog";
import { CrewManagementSection } from "@/src/components/settings/CrewManagementSection";
import type { ColumnDef } from "@tanstack/react-table";

// ─── Types ────────────────────────────────────────────────────────────────────

interface SystemSettings {
  base_price?: number;
  rush_fee?: number;
  quote_expiry_days?: number;
  [key: string]: unknown;
}

interface Holiday {
  id: string;
  date: string;
  name: string;
  recurring: boolean;
  createdAt: string;
}

interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
  team?: string;
  platformAccess: string;
  active: boolean;
  lastLoginAt?: string;
  crewId?: string | null;
  crewName?: string | null;
}

interface PendingInvitation {
  id: string;
  email: string;
  name: string;
  role: string;
  invitedAt: string;
  expiresAt: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getTokenPayload(): { role?: string; userId?: string } {
  if (typeof window === "undefined") return {};
  try {
    const token = localStorage.getItem("pi_auth_token");
    if (!token) return {};
    return JSON.parse(atob(token.split(".")[1]!)) as { role?: string; userId?: string };
  } catch {
    return {};
  }
}

const ADMIN_ROLES = new Set(["super_admin", "admin", "office_manager"]);

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

// ─── Setting Row ──────────────────────────────────────────────────────────────

interface SettingRowProps {
  settingKey: string;
  label: string;
  description: string;
  value: unknown;
  prefix?: string;
  suffix?: string;
  type?: "number" | "text";
  onSave: (key: string, value: unknown) => Promise<void>;
}

function SettingRow({ settingKey, label, description, value, prefix, suffix, type = "number", onSave }: SettingRowProps) {
  const [editing, setEditing] = useState(false);
  const [inputValue, setInputValue] = useState(String(value ?? ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const parsed = type === "number" ? Number(inputValue) : inputValue;
      if (type === "number" && isNaN(parsed as number)) {
        setError("Must be a valid number");
        return;
      }
      await onSave(settingKey, parsed);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setInputValue(String(value ?? ""));
    setEditing(false);
    setError(null);
  };

  return (
    <div className="flex items-start justify-between gap-4 py-4 border-b border-border last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        {error && <p className="text-xs text-destructive mt-1">{error}</p>}
      </div>

      {editing ? (
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            {prefix && (
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                {prefix}
              </span>
            )}
            <Input
              type={type}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className={`h-8 w-28 text-sm ${prefix ? "pl-6" : ""} ${suffix ? "pr-8" : ""}`}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleSave();
                if (e.key === "Escape") handleCancel();
              }}
            />
            {suffix && (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                {suffix}
              </span>
            )}
          </div>
          <Button size="icon" className="h-8 w-8" onClick={() => void handleSave()} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleCancel}>
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-sm font-semibold text-foreground font-mono tabular-nums">
            {prefix}{String(value ?? "—")}{suffix}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 opacity-60 hover:opacity-100"
            onClick={() => setEditing(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSettings>({});
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [holidaysLoading, setHolidaysLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add holiday form
  const [newDate, setNewDate] = useState("");
  const [newName, setNewName] = useState("");
  const [newRecurring, setNewRecurring] = useState(false);
  const [addingHoliday, setAddingHoliday] = useState(false);
  const [addHolidayError, setAddHolidayError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // User management state
  const [showInvite, setShowInvite] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const { role: currentUserRole = "", userId: currentUserId = "" } = getTokenPayload();
  const isAdmin = ADMIN_ROLES.has(currentUserRole);

  const {
    data: users,
    loading: usersLoading,
    error: usersError,
    page: usersPage,
    setPage: setUsersPage,
    limit: usersLimit,
    setLimit: setUsersLimit,
    total: usersTotal,
    refetch: refetchUsers,
  } = useDashboard<AppUser>("/api/users", undefined, { tableKey: "users" });

  const {
    data: invitations,
    loading: invitationsLoading,
    error: invitationsError,
    page: invitationsPage,
    setPage: setInvitationsPage,
    limit: invitationsLimit,
    setLimit: setInvitationsLimit,
    total: invitationsTotal,
    refetch: refetchInvitations,
  } = useDashboard<PendingInvitation>("/api/users/invitations", undefined, { tableKey: "invitations" });

  const resendInvite = useCallback(
    async (id: string) => {
      setResendingId(id);
      try {
        await api.post(`/api/users/invitations/${id}/resend`);
        refetchInvitations();
      } catch {
        // swallow
      } finally {
        setResendingId(null);
      }
    },
    [refetchInvitations]
  );

  const toggleActive = useCallback(
    async (user: AppUser) => {
      setTogglingId(user.id);
      try {
        await api.put(`/api/users/${user.id}`, { is_active: !user.active });
        refetchUsers();
      } catch {
        // swallow
      } finally {
        setTogglingId(null);
      }
    },
    [refetchUsers]
  );

  const userColumns: ColumnDef<AppUser>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-foreground">{row.original.name}</p>
          <p className="text-xs text-muted-foreground">{row.original.email}</p>
        </div>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ getValue }) => {
        const role = getValue<string>();
        return <StatusBadge status={ROLE_LABELS[role] ?? role} />;
      },
    },
    {
      accessorKey: "team",
      header: "Team",
      cell: ({ getValue }) => {
        const team = getValue<string | undefined>();
        const label = TEAM_OPTIONS.find((o) => o.value === team)?.label ?? team;
        return <span className="text-sm text-muted-foreground">{label ?? "—"}</span>;
      },
    },
    {
      accessorKey: "platformAccess",
      header: "Platform",
      cell: ({ getValue }) => (
        <span className="capitalize text-sm text-muted-foreground">{getValue<string>()}</span>
      ),
    },
    {
      accessorKey: "active",
      header: "Status",
      cell: ({ getValue }) => (
        <StatusBadge status={getValue<boolean>() ? "active" : "inactive"} />
      ),
    },
    {
      accessorKey: "lastLoginAt",
      header: "Last Login",
      cell: ({ getValue }) => {
        const val = getValue<string | undefined>();
        return (
          <span className="text-sm text-muted-foreground">
            {val ? new Date(val).toLocaleDateString() : "Never"}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const user = row.original;
        const isToggling = togglingId === user.id;
        const canEdit = canEditUser(currentUserRole, user.role);
        return (
          <div className="flex items-center gap-1">
            {canEdit && (
              <button
                onClick={() => setEditingUser(user)}
                title="Edit user"
                className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={() => void toggleActive(user)}
              disabled={isToggling}
              title={user.active ? "Deactivate user" : "Activate user"}
              className="text-muted-foreground hover:text-foreground disabled:opacity-50 transition-colors p-1 rounded"
            >
              {user.active ? (
                <ToggleRight className="h-5 w-5 text-green-600" />
              ) : (
                <ToggleLeft className="h-5 w-5" />
              )}
            </button>
          </div>
        );
      },
      enableSorting: false,
    },
  ];

  const inviteColumns: ColumnDef<PendingInvitation>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-foreground">{row.original.name}</p>
          <p className="text-xs text-muted-foreground">{row.original.email}</p>
        </div>
      ),
    },
    {
      accessorKey: "role",
      header: "Role",
      cell: ({ getValue }) => {
        const role = getValue<string>();
        return <StatusBadge status={ROLE_LABELS[role] ?? role} />;
      },
    },
    {
      accessorKey: "invitedAt",
      header: "Invited",
      cell: ({ getValue }) => (
        <span className="text-sm text-muted-foreground">
          {new Date(getValue<string>()).toLocaleDateString()}
        </span>
      ),
    },
    {
      accessorKey: "expiresAt",
      header: "Expires",
      cell: ({ getValue }) => {
        const date = new Date(getValue<string>());
        const expired = date < new Date();
        return (
          <span className={`text-sm ${expired ? "text-destructive" : "text-muted-foreground"}`}>
            {expired ? "Expired" : date.toLocaleDateString()}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const inv = row.original;
        const isResending = resendingId === inv.id;
        return (
          <button
            onClick={() => void resendInvite(inv.id)}
            disabled={isResending}
            title="Resend invitation"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary disabled:opacity-50 transition-colors px-2 py-1 rounded border border-border hover:border-primary/30"
          >
            {isResending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            {isResending ? "Sending..." : "Resend"}
          </button>
        );
      },
      enableSorting: false,
    },
  ];

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get<SystemSettings>("/api/settings");
      setSettings(res.data ?? {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHolidays = useCallback(async () => {
    setHolidaysLoading(true);
    try {
      const res = await api.get<Holiday[]>("/api/settings/holidays");
      const data = res.data;
      setHolidays(Array.isArray(data) ? data : []);
    } catch {
      setHolidays([]);
    } finally {
      setHolidaysLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettings();
    void fetchHolidays();
  }, [fetchSettings, fetchHolidays]);

  const handleSaveSetting = async (key: string, value: unknown) => {
    await api.put(`/api/settings/${key}`, { value });
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddHoliday = async () => {
    if (!newDate || !newName.trim()) {
      setAddHolidayError("Date and name are required.");
      return;
    }
    setAddingHoliday(true);
    setAddHolidayError(null);
    try {
      const res = await api.post<Holiday>("/api/settings/holidays", {
        date: newDate,
        name: newName.trim(),
        recurring: newRecurring,
      });
      setHolidays((prev) => [...prev, res.data].sort((a, b) => a.date.localeCompare(b.date)));
      setNewDate("");
      setNewName("");
      setNewRecurring(false);
    } catch (err) {
      setAddHolidayError(err instanceof Error ? err.message : "Failed to add holiday");
    } finally {
      setAddingHoliday(false);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    setDeletingId(id);
    try {
      await api.delete(`/api/settings/holidays/${id}`);
      setHolidays((prev) => prev.filter((h) => h.id !== id));
    } finally {
      setDeletingId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <div className="rounded-full bg-muted p-4">
          <ShieldAlert className="h-8 w-8 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Admin Access Required</h2>
          <p className="text-sm text-muted-foreground mt-1">
            You don&apos;t have permission to view system settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Settings2 className="h-5 w-5 text-muted-foreground" />
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Settings</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Configure portal-wide pricing, scheduling, and team access.
        </p>
      </div>

      {/* ── User Management ── */}
      <div className="space-y-6">
        {/* Section header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-lg font-semibold text-foreground tracking-tight">User Management</h2>
              <p className="text-sm text-muted-foreground">Manage team access and permissions</p>
            </div>
          </div>
          <button
            onClick={() => setShowInvite(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            Invite User
          </button>
        </div>

        {(usersError ?? invitationsError) && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">
            {usersError ?? invitationsError}
          </p>
        )}

        {/* Team Members table */}
        <div className="bg-card border border-border rounded-xl">
          <div className="px-4 pt-4 pb-2 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Team Members</h3>
            {!usersLoading && (
              <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-medium">
                {usersTotal} {usersTotal === 1 ? "member" : "members"}
              </span>
            )}
          </div>
          <div className="p-4">
            <DataTable
              columns={userColumns}
              data={users}
              loading={usersLoading}
              emptyMessage="No users found"
              pagination={{
                page: usersPage,
                limit: usersLimit,
                total: usersTotal,
                onPageChange: setUsersPage,
                onLimitChange: setUsersLimit,
              }}
            />
          </div>
        </div>

        {/* Pending Invitations table */}
        {(invitationsLoading || invitationsTotal > 0) && (
          <div className="bg-card border border-border rounded-xl">
            <div className="px-4 pt-4 pb-2 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Pending Invitations</h3>
              {invitationsTotal > 0 && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                  {invitationsTotal}
                </span>
              )}
            </div>
            <div className="p-4">
              <DataTable
                columns={inviteColumns}
                data={invitations}
                loading={invitationsLoading}
                emptyMessage="No pending invitations"
                pagination={{
                  page: invitationsPage,
                  limit: invitationsLimit,
                  total: invitationsTotal,
                  onPageChange: setInvitationsPage,
                  onLimitChange: setInvitationsLimit,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Crew Management ── */}
      <CrewManagementSection />

      {error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* ── System Settings: two-column grid on wide screens ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

      {/* ── Pricing & Configuration ── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border bg-muted/40">
          <h2 className="text-sm font-semibold text-foreground">Pricing & Configuration</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Click the edit icon to change a value</p>
        </div>
        <div className="px-5">
          {loading ? (
            <div className="space-y-4 py-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 rounded-lg" />
              ))}
            </div>
          ) : (
            <>
              <SettingRow
                settingKey="base_price"
                label="Base Price"
                description="Default price applied to new survey orders"
                value={settings["base_price"] ?? 495}
                prefix="$"
                type="number"
                onSave={handleSaveSetting}
              />
              <SettingRow
                settingKey="rush_fee"
                label="Rush Fee"
                description="Additional fee applied to rush orders (due within 7 business days)"
                value={settings["rush_fee"] ?? 100}
                prefix="$"
                type="number"
                onSave={handleSaveSetting}
              />
              <SettingRow
                settingKey="quote_expiry_days"
                label="Quote Expiry"
                description="Number of days before a sent quote automatically expires"
                value={settings["quote_expiry_days"] ?? 30}
                suffix=" days"
                type="number"
                onSave={handleSaveSetting}
              />
            </>
          )}
        </div>
      </div>

      {/* ── Holiday Calendar ── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">Holiday Calendar</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Holidays are excluded from business day calculations
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 opacity-60 hover:opacity-100"
            onClick={() => void fetchHolidays()}
            title="Refresh"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Add Holiday Form */}
        <div className="px-5 py-4 border-b border-border bg-muted/20">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Add Holiday
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1">
              <Label htmlFor="holiday-date" className="sr-only">Date</Label>
              <Input
                id="holiday-date"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9 text-sm"
                placeholder="YYYY-MM-DD"
              />
            </div>
            <div className="flex-[2]">
              <Label htmlFor="holiday-name" className="sr-only">Name</Label>
              <Input
                id="holiday-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-9 text-sm"
                placeholder="Holiday name"
                onKeyDown={(e) => e.key === "Enter" && void handleAddHoliday()}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Switch
                id="recurring"
                checked={newRecurring}
                onCheckedChange={setNewRecurring}
              />
              <Label htmlFor="recurring" className="text-xs text-muted-foreground whitespace-nowrap cursor-pointer">
                Yearly
              </Label>
            </div>
            <Button
              onClick={() => void handleAddHoliday()}
              disabled={addingHoliday}
              className="h-9 text-sm shrink-0"
              size="sm"
            >
              {addingHoliday ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
              ) : (
                <Plus className="h-3.5 w-3.5 mr-1.5" />
              )}
              Add
            </Button>
          </div>
          {addHolidayError && (
            <p className="text-xs text-destructive mt-2">{addHolidayError}</p>
          )}
        </div>

        {/* Holiday List */}
        <div>
          {holidaysLoading ? (
            <div className="px-5 py-4 space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 rounded-lg" />)}
            </div>
          ) : holidays.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <CalendarDays className="h-6 w-6 text-muted-foreground mx-auto mb-2 opacity-40" />
              <p className="text-sm text-muted-foreground">No holidays configured.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {holidays.map((holiday) => (
                <div
                  key={holiday.id}
                  className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{holiday.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(holiday.date)}
                        {holiday.recurring && (
                          <span className="ml-1.5 text-[10px] bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400 px-1.5 py-0.5 rounded font-medium">
                            Yearly
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                    onClick={() => void handleDeleteHoliday(holiday.id)}
                    disabled={deletingId === holiday.id}
                    title="Remove holiday"
                  >
                    {deletingId === holiday.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      </div>{/* ── end system settings grid ── */}

      {/* ── Dialogs ── */}
      <InviteUserDialog
        open={showInvite}
        onOpenChange={setShowInvite}
        onSuccess={() => { refetchUsers(); refetchInvitations(); }}
      />

      <EditUserDialog
        open={!!editingUser}
        onOpenChange={(open) => { if (!open) setEditingUser(null); }}
        user={editingUser}
        currentUserRole={currentUserRole}
        currentUserId={currentUserId}
        onSuccess={() => { refetchUsers(); setEditingUser(null); }}
      />
    </div>
  );
}
