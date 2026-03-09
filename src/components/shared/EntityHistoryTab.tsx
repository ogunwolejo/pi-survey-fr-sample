"use client";

import { useEffect, useState } from "react";
import { api } from "@/src/lib/api-client";
import { Clock, User } from "lucide-react";

interface AuditEntry {
  id: string;
  action: string;
  userName: string;
  changeSummary: string;
  changedAt: string;
  source: string;
}

interface EntityHistoryTabProps {
  entityType: string;
  entityId: string;
}

export function EntityHistoryTab({ entityType, entityId }: EntityHistoryTabProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!entityId) return;
    api
      .get<AuditEntry[]>(`/api/audit/${entityType}/${entityId}?limit=50`)
      .then((res) => setEntries(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [entityType, entityId]);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-12 rounded bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">No history yet.</p>;
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div key={entry.id} className="flex gap-3 text-sm">
          <div className="flex-shrink-0 mt-0.5">
            <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-foreground">{entry.changeSummary}</p>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
              <span>{entry.userName}</span>
              <Clock className="h-3 w-3" />
              <span>{new Date(entry.changedAt).toLocaleString()}</span>
              <span className="capitalize bg-muted px-1.5 py-0.5 rounded text-[10px]">
                {entry.source.replace("_", " ")}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
