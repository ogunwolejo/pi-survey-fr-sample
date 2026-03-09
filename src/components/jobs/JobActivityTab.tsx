"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Button } from "@/src/components/ui/button";
import { api, ApiClientError } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { MentionInput } from "@/src/components/quotes/MentionInput";
import { JobActivityMessage } from "@/src/components/jobs/JobActivityMessage";

interface ActivityEntry {
  id: string;
  eventType: string;
  content: string;
  metadata?: Record<string, unknown> | null;
  userId: string | null;
  user?: { id: string; name: string; image?: string | null; role?: string } | null;
  createdAt: string;
  source: "chat" | "activity";
}

interface JobActivityTabProps {
  jobId: string;
  currentUserId?: string;
  embedded?: boolean;
}

export function JobActivityTab({ jobId, currentUserId, embedded = false }: JobActivityTabProps) {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [mentionIds, setMentionIds] = useState<string[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { on, joinRoom, onReconnect } = useSocket();

  const fetchFeed = useCallback(
    async (pageNum: number) => {
      setLoading(true);
      try {
        const res = await api.get<{ data: ActivityEntry[]; meta: { total: number } }>(
          `/api/jobs/${jobId}/activity?page=${pageNum}&limit=50`,
        );
        const responseData = res.data as unknown as { data: ActivityEntry[]; meta: { total: number } };
        const feedEntries = responseData.data ?? [];
        const totalCount = responseData.meta?.total ?? 0;
        if (pageNum === 1) {
          setEntries(feedEntries);
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
        } else {
          setEntries((prev) => [...feedEntries, ...prev]);
        }
        setTotal(totalCount);
      } catch {
        // ignore fetch errors silently
      } finally {
        setLoading(false);
      }
    },
    [jobId],
  );

  useEffect(() => {
    void fetchFeed(1);
  }, [fetchFeed]);

  useEffect(() => {
    const room = `job:chat:${jobId}`;
    joinRoom(room);

    const removeActivityListener = on<ActivityEntry>("job:activity:new", (entry) => {
      setEntries((prev) => {
        if (prev.some((e) => e.id === entry.id)) return prev;
        return [...prev, entry];
      });
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    });

    const removeChatListener = on<ActivityEntry>("job:chat:message", (msg) => {
      const entry: ActivityEntry = {
        id: msg.id,
        eventType: "message",
        content: msg.content,
        metadata: msg.metadata,
        userId: msg.userId,
        user: msg.user,
        createdAt: msg.createdAt,
        source: "chat",
      };
      setEntries((prev) => {
        if (prev.some((e) => e.id === entry.id)) return prev;
        return [...prev, entry];
      });
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    });

    const removeReconnectListener = onReconnect(() => {
      joinRoom(room);
      void fetchFeed(1);
    });

    return () => {
      removeActivityListener();
      removeChatListener();
      removeReconnectListener();
    };
  }, [jobId, on, joinRoom, onReconnect, fetchFeed]);

  const handleSend = async () => {
    if (!message.trim()) return;
    setSending(true);
    setSendError(null);
    try {
      await api.post<ActivityEntry>(`/api/jobs/${jobId}/activity`, {
        content: message,
        mentions: mentionIds,
      });
      setMessage("");
      setMentionIds([]);
    } catch (err) {
      setSendError(err instanceof ApiClientError ? err.message : "Failed to send");
    } finally {
      setSending(false);
    }
  };

  if (loading && entries.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {entries.length < total && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            disabled={loading}
            onClick={() => {
              const next = page + 1;
              setPage(next);
              void fetchFeed(next);
            }}
          >
            Load older messages
          </Button>
        )}

        {entries.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            No messages yet. Start the conversation!
          </p>
        ) : (
          entries.map((entry) => (
            <JobActivityMessage key={entry.id} entry={entry} currentUserId={currentUserId} />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border p-3 space-y-2 bg-card shrink-0">
        <MentionInput
          value={message}
          onChange={(val, ids) => {
            setMessage(val);
            setMentionIds(ids);
          }}
          disabled={sending}
          currentUserId={currentUserId}
        />
        {sendError && <p className="text-xs text-destructive">{sendError}</p>}
        <div className="flex justify-end">
          <Button
            size="sm"
            disabled={sending || !message.trim()}
            onClick={() => void handleSend()}
          >
            {sending ? "Sending…" : "Send"}
          </Button>
        </div>
      </div>
    </div>
  );
}
