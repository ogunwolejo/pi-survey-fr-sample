"use client";

import { useState, useCallback } from "react";
import {
  Users,
  Plus,
  Loader2,
  ChevronDown,
  ChevronRight,
  UserPlus,
  UserMinus,
  Mail,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
} from "lucide-react";
import { api } from "@/src/lib/api-client";
import { useDashboard } from "@/src/hooks/useDashboard";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { ROLE_LABELS } from "@/src/lib/role-utils";
import { AddCrewMemberDialog } from "@/src/components/settings/AddCrewMemberDialog";
import { InviteToCrewDialog } from "@/src/components/settings/InviteToCrewDialog";

interface Crew {
  id: string;
  crewNumber: number;
  name: string;
  isActive: boolean;
  memberCount: number;
  pendingInviteCount: number;
  createdAt: string;
}

interface CrewMember {
  id: string;
  name: string;
  email: string;
  role: string;
  platformAccess: string;
  isActive: boolean;
}

interface PendingInvitation {
  id: string;
  email: string;
  name: string;
  role: string;
  expiresAt: string;
  createdAt: string;
}

interface CrewDetail {
  id: string;
  name: string;
  members: CrewMember[];
  pendingInvitations: PendingInvitation[];
}

export function CrewManagementSection() {
  const [creating, setCreating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CrewDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [addMemberCrewId, setAddMemberCrewId] = useState<string | null>(null);
  const [addMemberCrewName, setAddMemberCrewName] = useState("");
  const [inviteCrewId, setInviteCrewId] = useState<string | null>(null);
  const [inviteCrewName, setInviteCrewName] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [resendingInviteId, setResendingInviteId] = useState<string | null>(null);

  const {
    data: crews,
    loading,
    error,
    refetch,
  } = useDashboard<Crew>("/api/crews", undefined, { tableKey: "crews", initialLimit: 50 });

  const handleCreate = useCallback(async () => {
    setCreating(true);
    setActionError(null);
    try {
      await api.post("/api/crews");
      refetch();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to create crew");
    } finally {
      setCreating(false);
    }
  }, [refetch]);

  const fetchDetail = useCallback(async (crewId: string) => {
    setDetailLoading(true);
    try {
      const res = await api.get<CrewDetail>(`/api/crews/${crewId}`);
      setDetail(res.data);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const toggleExpand = useCallback(
    (crewId: string) => {
      if (expandedId === crewId) {
        setExpandedId(null);
        setDetail(null);
      } else {
        setExpandedId(crewId);
        void fetchDetail(crewId);
      }
    },
    [expandedId, fetchDetail]
  );

  const handleToggleActive = useCallback(
    async (crew: Crew) => {
      setTogglingId(crew.id);
      setActionError(null);
      try {
        await api.put(`/api/crews/${crew.id}`, { is_active: !crew.isActive });
        refetch();
        if (expandedId === crew.id) void fetchDetail(crew.id);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Failed to update crew");
      } finally {
        setTogglingId(null);
      }
    },
    [refetch, expandedId, fetchDetail]
  );

  const handleRemoveMember = useCallback(
    async (crewId: string, userId: string) => {
      setRemovingMemberId(userId);
      setActionError(null);
      try {
        await api.delete(`/api/crews/${crewId}/members/${userId}`);
        refetch();
        void fetchDetail(crewId);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Failed to remove member");
      } finally {
        setRemovingMemberId(null);
      }
    },
    [refetch, fetchDetail]
  );

  const resendCrewInvite = useCallback(
    async (inviteId: string, crewId: string) => {
      setResendingInviteId(inviteId);
      try {
        await api.post(`/api/users/invitations/${inviteId}/resend`);
        void fetchDetail(crewId);
      } catch {
        // swallow
      } finally {
        setResendingInviteId(null);
      }
    },
    [fetchDetail]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" />
          <div>
            <h2 className="text-lg font-semibold text-foreground tracking-tight">Crew Management</h2>
            <p className="text-sm text-muted-foreground">Organize field teams into crews</p>
          </div>
        </div>
        <button
          onClick={() => void handleCreate()}
          disabled={creating}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          Create Crew
        </button>
      </div>

      {(error ?? actionError) && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3">
          {error ?? actionError}
        </p>
      )}

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto" />
            <p className="text-sm text-muted-foreground mt-2">Loading crews...</p>
          </div>
        ) : crews.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-foreground">No crews yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Create your first crew to start organizing field teams.
            </p>
            <button
              onClick={() => void handleCreate()}
              disabled={creating}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Create Crew
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {crews.map((crew) => {
              const isExpanded = expandedId === crew.id;
              const isToggling = togglingId === crew.id;

              return (
                <div key={crew.id}>
                  <div
                    className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer"
                    onClick={() => toggleExpand(crew.id)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-muted-foreground">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{crew.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-muted-foreground">
                            {crew.memberCount} {crew.memberCount === 1 ? "member" : "members"}
                          </span>
                          {crew.pendingInviteCount > 0 && (
                            <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                              {crew.pendingInviteCount} pending
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <StatusBadge status={crew.isActive ? "active" : "inactive"} />
                      <button
                        onClick={() => void handleToggleActive(crew)}
                        disabled={isToggling}
                        title={crew.isActive ? "Deactivate crew" : "Activate crew"}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-50 transition-colors p-1 rounded"
                      >
                        {crew.isActive ? (
                          <ToggleRight className="h-5 w-5 text-green-600" />
                        ) : (
                          <ToggleLeft className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-4 pb-4 bg-muted/10 border-t border-border">
                      {detailLoading ? (
                        <div className="py-6 text-center">
                          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mx-auto" />
                        </div>
                      ) : detail ? (
                        <div className="space-y-4 pt-3">
                          {/* Action buttons */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => { setAddMemberCrewId(crew.id); setAddMemberCrewName(crew.name); }}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted transition-colors"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Add Member
                            </button>
                            <button
                              onClick={() => { setInviteCrewId(crew.id); setInviteCrewName(crew.name); }}
                              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-lg hover:bg-muted transition-colors"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              Invite New Person
                            </button>
                          </div>

                          {/* Members */}
                          {detail.members.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                Members ({detail.members.length})
                              </p>
                              <div className="space-y-1">
                                {detail.members.map((member) => (
                                  <div
                                    key={member.id}
                                    className={`flex items-center justify-between px-3 py-2 rounded-lg border border-border bg-card ${!member.isActive ? "opacity-50" : ""}`}
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className="min-w-0">
                                        <p className="text-sm font-medium text-foreground truncate">
                                          {member.name}
                                          {!member.isActive && (
                                            <span className="ml-1.5 text-xs text-muted-foreground">(inactive)</span>
                                          )}
                                        </p>
                                        <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <StatusBadge status={ROLE_LABELS[member.role] ?? member.role} />
                                      <span className="text-xs text-muted-foreground capitalize">{member.platformAccess}</span>
                                      <button
                                        onClick={() => void handleRemoveMember(crew.id, member.id)}
                                        disabled={removingMemberId === member.id}
                                        title="Remove from crew"
                                        className="text-muted-foreground hover:text-destructive disabled:opacity-50 transition-colors p-1 rounded"
                                      >
                                        {removingMemberId === member.id ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <UserMinus className="h-3.5 w-3.5" />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Pending Invitations */}
                          {detail.pendingInvitations.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                                Pending Invitations ({detail.pendingInvitations.length})
                              </p>
                              <div className="space-y-1">
                                {detail.pendingInvitations.map((inv) => (
                                  <div
                                    key={inv.id}
                                    className="flex items-center justify-between px-3 py-2 rounded-lg border border-dashed border-border bg-card"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-foreground truncate">{inv.name}</p>
                                      <p className="text-xs text-muted-foreground truncate">{inv.email}</p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                                        Pending
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        Expires {new Date(inv.expiresAt).toLocaleDateString()}
                                      </span>
                                      <button
                                        onClick={() => void resendCrewInvite(inv.id, crew.id)}
                                        disabled={resendingInviteId === inv.id}
                                        title="Resend invitation"
                                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary disabled:opacity-50 transition-colors px-1.5 py-0.5 rounded border border-border hover:border-primary/30"
                                      >
                                        {resendingInviteId === inv.id ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <RefreshCw className="h-3 w-3" />
                                        )}
                                        Resend
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {detail.members.length === 0 && detail.pendingInvitations.length === 0 && (
                            <p className="text-sm text-muted-foreground py-2">
                              No members yet. Add existing users or invite new people to this crew.
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AddCrewMemberDialog
        open={!!addMemberCrewId}
        onOpenChange={(open) => { if (!open) setAddMemberCrewId(null); }}
        crewId={addMemberCrewId ?? ""}
        crewName={addMemberCrewName}
        onSuccess={() => {
          setAddMemberCrewId(null);
          refetch();
          if (expandedId) void fetchDetail(expandedId);
        }}
      />

      <InviteToCrewDialog
        open={!!inviteCrewId}
        onOpenChange={(open) => { if (!open) setInviteCrewId(null); }}
        crewId={inviteCrewId ?? ""}
        crewName={inviteCrewName}
        onSuccess={() => {
          setInviteCrewId(null);
          refetch();
          if (expandedId) void fetchDetail(expandedId);
        }}
      />
    </div>
  );
}
