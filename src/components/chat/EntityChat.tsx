"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/src/components/ui/button";
import { Send } from "lucide-react";
import { useEntityChat } from "@/src/hooks/useEntityChat";
import { ChatMessage } from "./ChatMessage";
import { MentionInput } from "./MentionInput";

interface EntityChatProps {
  entityType: "quote" | "order" | "job";
  entityId: string;
  currentUserId?: string;
}

export function EntityChat({ entityType, entityId, currentUserId }: EntityChatProps) {
  const {
    messages,
    loading,
    sending,
    error,
    hasMore,
    sendMessage,
    loadOlder,
  } = useEntityChat(entityType, entityId);

  const [message, setMessage] = useState("");
  const [mentionIds, setMentionIds] = useState<string[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isInitialLoad = useRef(true);
  const prevMessagesLen = useRef(0);

  const hasMentions = mentionIds.length > 0;

  const isNearBottom = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }, []);

  useEffect(() => {
    if (!loading && messages.length > 0) {
      if (isInitialLoad.current) {
        isInitialLoad.current = false;
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "instant" }), 50);
      } else if (messages.length > prevMessagesLen.current && isNearBottom()) {
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
      }
      prevMessagesLen.current = messages.length;
    }
  }, [messages, loading, isNearBottom]);

  const handleLoadOlder = () => {
    const el = scrollContainerRef.current;
    const prevScrollHeight = el?.scrollHeight ?? 0;
    loadOlder();
    requestAnimationFrame(() => {
      if (el) {
        const newScrollHeight = el.scrollHeight;
        el.scrollTop = newScrollHeight - prevScrollHeight;
      }
    });
  };

  const handleSend = async () => {
    if (!message.trim() || !hasMentions) return;
    setSendError(null);
    try {
      await sendMessage(message.trim(), mentionIds);
      setMessage("");
      setMentionIds([]);
    } catch {
      setSendError(error ?? "Failed to send message");
    }
  };

  const handleMentionsChange = useCallback((ids: string[]) => {
    setMentionIds(ids);
  }, []);

  if (loading && messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3"
      >
        {hasMore && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            disabled={loading}
            onClick={handleLoadOlder}
          >
            Load older messages
          </Button>
        )}

        {messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">
            No messages yet. Mention someone to start the conversation!
          </p>
        ) : (
          messages.map((msg) => (
            <ChatMessage key={msg.id} entry={msg} currentUserId={currentUserId} />
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border p-3 space-y-2 bg-card shrink-0">
        <MentionInput
          value={message}
          onChange={setMessage}
          onMentionsChange={handleMentionsChange}
          disabled={sending}
          currentUserId={currentUserId}
        />
        {sendError && <p className="text-xs text-destructive">{sendError}</p>}
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {hasMentions
              ? `${mentionIds.length} mention${mentionIds.length > 1 ? "s" : ""}`
              : ""}
          </p>
          <Button
            size="sm"
            disabled={sending || !message.trim() || !hasMentions}
            onClick={() => void handleSend()}
          >
            <Send className="h-4 w-4 mr-1.5" />
            {sending ? "Sending…" : "Send"}
          </Button>
        </div>
      </div>
    </div>
  );
}
