"use client";

import { useState, useRef, useEffect } from "react";
import {
  Send,
  Loader2,
  MessageSquare,
  Activity,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import { Badge } from "@/src/components/ui/badge";
import { useJobChat, type ChatMessage } from "@/src/hooks/useJobChat";

interface TeamChatProps {
  jobId: string;
  currentUserId: string;
  embedded?: boolean;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderContent(content: string): React.ReactNode {
  // Render @[userId] mentions as styled spans
  const parts = content.split(/(@\[[^\]]+\])/g);
  return parts.map((part, i) => {
    if (part.startsWith("@[") && part.endsWith("]")) {
      const userId = part.slice(2, -1);
      return (
        <span key={i} className="text-primary font-medium">
          @{userId.slice(0, 8)}
        </span>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function SystemEventMessage({ message }: { message: ChatMessage }) {
  return (
    <div className="flex items-center gap-2 py-1">
      <div className="flex-1 border-t border-dashed border-border" />
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-2">
        <Activity className="h-3 w-3" />
        <span>{message.content}</span>
        <span className="text-muted-foreground/60">·</span>
        <span>{formatTime(message.createdAt)}</span>
      </div>
      <div className="flex-1 border-t border-dashed border-border" />
    </div>
  );
}

function UserMessage({ message, isOwn }: { message: ChatMessage; isOwn: boolean }) {
  const author = message.author;
  const initials = author?.name
    ? author.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <div className={`flex gap-2.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
      <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5 ${
        isOwn ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      }`}>
        {initials}
      </div>
      <div className={`max-w-[75%] space-y-1 ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
        <div className={`flex items-center gap-1.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
          <span className="text-xs font-medium text-foreground">{author?.name ?? "Unknown"}</span>
          {author?.role && (
            <Badge variant="outline" className="text-[10px] py-0 px-1 font-normal">
              {author.role.replace(/_/g, " ")}
            </Badge>
          )}
          <span className="text-xs text-muted-foreground">{formatTime(message.createdAt)}</span>
        </div>
        <div className={`rounded-lg px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words ${
          isOwn
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : "bg-card border border-border rounded-tl-sm"
        }`}>
          {renderContent(message.content)}
        </div>
      </div>
    </div>
  );
}

export function TeamChat({ jobId, currentUserId, embedded = false }: TeamChatProps) {
  const [input, setInput] = useState("");
  const [isOpen, setIsOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { messages, loading, sending, error, hasMore, sendMessage, loadMore } = useJobChat(jobId);

  useEffect(() => {
    if (messagesEndRef.current && (isOpen || embedded)) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, embedded]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;
    setInput("");
    await sendMessage(content);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  if (embedded) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {hasMore && (
            <div className="text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="text-xs text-primary hover:underline disabled:opacity-50"
              >
                Load earlier messages
              </button>
            </div>
          )}

          {loading && messages.length === 0 && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          )}

          {!loading && messages.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No messages yet. Start the conversation!
            </p>
          )}

          {messages.map((msg) =>
            msg.isSystemEvent ? (
              <SystemEventMessage key={msg.id} message={msg} />
            ) : (
              <UserMessage
                key={msg.id}
                message={msg}
                isOwn={msg.authorId === currentUserId}
              />
            )
          )}
          <div ref={messagesEndRef} />
        </div>

        {error && (
          <p className="text-xs text-destructive bg-destructive/10 px-4 py-1">{error}</p>
        )}

        <div className="border-t border-border p-3">
          <div className="flex gap-2 items-end">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
              className="resize-none text-sm min-h-[60px] max-h-[120px]"
              rows={2}
            />
            <Button
              size="icon"
              onClick={() => void handleSend()}
              disabled={!input.trim() || sending}
              className="h-9 w-9 shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Use @[userId] to mention a team member
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        className="flex items-center justify-between w-full px-4 py-3 bg-card cursor-pointer hover:bg-muted/50 transition-colors text-left"
        onClick={() => setIsOpen((o) => !o)}
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-semibold text-sm">Team Chat</h3>
          {messages.length > 0 && (
            <Badge variant="secondary" className="text-xs">{messages.length}</Badge>
          )}
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "" : "-rotate-90"}`} />
      </button>

      {isOpen && (
        <div className="bg-background flex flex-col" style={{ maxHeight: "480px" }}>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0" style={{ maxHeight: "360px" }}>
            {hasMore && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loading}
                  className="text-xs text-primary hover:underline disabled:opacity-50"
                >
                  Load earlier messages
                </button>
              </div>
            )}

            {loading && messages.length === 0 && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            )}

            {!loading && messages.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No messages yet. Start the conversation!
              </p>
            )}

            {messages.map((msg) =>
              msg.isSystemEvent ? (
                <SystemEventMessage key={msg.id} message={msg} />
              ) : (
                <UserMessage
                  key={msg.id}
                  message={msg}
                  isOwn={msg.authorId === currentUserId}
                />
              )
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <p className="text-xs text-destructive bg-destructive/10 px-4 py-1">{error}</p>
          )}

          <div className="border-t border-border p-3">
            <div className="flex gap-2 items-end">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
                className="resize-none text-sm min-h-[60px] max-h-[120px]"
                rows={2}
              />
              <Button
                size="icon"
                onClick={() => void handleSend()}
                disabled={!input.trim() || sending}
                className="h-9 w-9 shrink-0"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Use @[userId] to mention a team member
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
