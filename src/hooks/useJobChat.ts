"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";

export interface ChatAuthor {
  id: string;
  name: string;
  role: string;
  image?: string | null;
}

export interface ChatAttachment {
  id: string;
  filename: string;
  mimeType: string | null;
  fileCategory: string | null;
}

export interface ChatMessage {
  id: string;
  jobId: string;
  authorId: string | null;
  author: ChatAuthor | null;
  content: string;
  isSystemEvent: boolean;
  mentionedUserIds: string[];
  attachments: ChatAttachment[];
  metadata: Record<string, unknown> | null;
  createdAt: string;
  editedAt: string | null;
}

interface PaginatedMessages {
  messages: ChatMessage[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export function useJobChat(jobId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const initialized = useRef(false);

  const { joinRoom, on } = useSocket();

  const fetchMessages = useCallback(async (fetchPage = 1, append = false) => {
    if (!jobId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<PaginatedMessages>(
        `/api/jobs/${jobId}/chat?page=${fetchPage}&limit=50`
      );
      const { messages: newMessages, pagination } = res.data;
      setMessages((prev) => append ? [...newMessages, ...prev] : newMessages);
      setHasMore(fetchPage < pagination.pages);
      setPage(fetchPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    if (!jobId || initialized.current) return;
    initialized.current = true;
    void fetchMessages(1);
  }, [jobId, fetchMessages]);

  useEffect(() => {
    if (!jobId) return;
    const room = `job:chat:${jobId}`;
    joinRoom(room);

    const off = on<ChatMessage>("job:chat:message", (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });

    return () => {
      off();
    };
  }, [jobId, joinRoom, on]);

  const sendMessage = useCallback(async (content: string, attachmentId?: string) => {
    if (!jobId || !content.trim()) return;
    setSending(true);
    setError(null);
    try {
      await api.post(`/api/jobs/${jobId}/chat`, { content, attachmentId });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }, [jobId]);

  const loadMore = useCallback(() => {
    if (hasMore && !loading) void fetchMessages(page + 1, true);
  }, [hasMore, loading, page, fetchMessages]);

  return { messages, loading, sending, error, hasMore, sendMessage, loadMore };
}
