"use client";

import { formatDistanceToNow, format } from "date-fns";
import { Activity, Settings } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";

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

interface JobActivityMessageProps {
  entry: ActivityEntry;
  currentUserId?: string;
}

function getUserInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function humanizeContent(content: string): string {
  return content
    .replace(/\*\*/g, "")
    .replace(/_/g, " ");
}

export function JobActivityMessage({ entry, currentUserId }: JobActivityMessageProps) {
  const isSystem = entry.eventType !== "message";
  const isOwnMessage = entry.userId === currentUserId;

  if (isSystem) {
    const IconComponent = entry.source === "activity" ? Activity : Settings;
    return (
      <div className="flex flex-col items-center gap-0.5 py-1.5">
        <div className="flex items-center gap-2 w-full">
          <div className="h-px flex-1 bg-border" />
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <IconComponent className="h-3 w-3 shrink-0" />
            <span>{humanizeContent(entry.content)}</span>
          </div>
          <div className="h-px flex-1 bg-border" />
        </div>
        <span
          className="text-[10px] text-muted-foreground/60"
          title={format(new Date(entry.createdAt), "PPpp")}
        >
          {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isOwnMessage ? "flex-row-reverse" : ""}`}>
      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-semibold text-primary">
        {entry.user ? getUserInitials(entry.user.name) : "?"}
      </div>
      <div
        className={`max-w-[80%] space-y-0.5 ${isOwnMessage ? "items-end" : "items-start"} flex flex-col`}
      >
        <div className={`flex items-center gap-1.5 ${isOwnMessage ? "flex-row-reverse" : ""}`}>
          <span className="text-xs font-medium">{entry.user?.name ?? "Unknown"}</span>
          {entry.user?.role && (
            <Badge variant="outline" className="text-[10px] py-0 px-1 font-normal">
              {entry.user.role.replace(/_/g, " ")}
            </Badge>
          )}
        </div>
        <div
          className={`rounded-xl px-3 py-2 text-sm whitespace-pre-wrap break-words ${
            isOwnMessage
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : "bg-muted rounded-tl-sm"
          }`}
        >
          {entry.content}
        </div>
        <span
          className="text-[10px] text-muted-foreground/60"
          title={format(new Date(entry.createdAt), "PPpp")}
        >
          {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
        </span>
      </div>
    </div>
  );
}
