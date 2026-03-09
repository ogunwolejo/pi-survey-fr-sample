"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { api, ApiClientError } from "@/src/lib/api-client";
import { useSocket } from "./useSocket";
import type { ChatMessageEntry } from "@/src/components/chat/ChatMessage";

type EntityType = "quote" | "order" | "job";

interface ChatMeta {
  limit: number;
  total: number;
  hasMore: boolean;
  oldestCursor: string | null;
}

interface ChatResponse {
  data: ChatMessageEntry[];
  meta: ChatMeta;
}

export function useEntityChat(entityType: EntityType, entityId: string) {
  const [messages, setMessages] = useState<ChatMessageEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const oldestCursorRef = useRef<string | null>(null);
  const { on, emit, onReconnect } = useSocket();

  const fetchMessages = useCallback(
    async (before?: string) => {
      setLoading(true);
      try {
        const qs = before
          ? `?limit=50&before=${encodeURIComponent(before)}`
          : "?limit=50";
        const res = await api.get<ChatResponse>(
          `/api/chat/${entityType}/${entityId}${qs}`,
        );
        const payload = res.data as unknown as ChatResponse;
        const fetched = payload.data ?? [];
        setTotal(payload.meta?.total ?? 0);
        setHasMore(payload.meta?.hasMore ?? false);
        oldestCursorRef.current = payload.meta?.oldestCursor ?? null;

        if (before) {
          setMessages((prev) => [...fetched, ...prev]);
        } else {
          setMessages(fetched);
        }
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : "Failed to load messages");
      } finally {
        setLoading(false);
      }
    },
    [entityType, entityId],
  );

  const loadOlder = useCallback(() => {
    if (oldestCursorRef.current) {
      void fetchMessages(oldestCursorRef.current);
    }
  }, [fetchMessages]);

  const sendMessage = useCallback(
    async (content: string, mentionIds: string[]) => {
      setSending(true);
      setError(null);
      try {
        await api.post(`/api/chat/${entityType}/${entityId}`, {
          content,
          mentions: mentionIds,
        });
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : "Failed to send message");
        throw err;
      } finally {
        setSending(false);
      }
    },
    [entityType, entityId],
  );

  useEffect(() => {
    void fetchMessages();
  }, [fetchMessages]);

  // Socket.io real-time
  useEffect(() => {
    emit("join:chat", { entityType, entityId });

    const removeListener = on<ChatMessageEntry>("chat:message:new", (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setTotal((t) => t + 1);
    });

    const removeReconnect = onReconnect(() => {
      emit("join:chat", { entityType, entityId });
      void fetchMessages();
    });

    return () => {
      emit("leave:chat", { entityType, entityId });
      removeListener();
      removeReconnect();
    };
  }, [entityType, entityId, on, emit, onReconnect, fetchMessages]);

  return {
    messages,
    loading,
    sending,
    error,
    hasMore,
    total,
    sendMessage,
    loadOlder,
  };
}
