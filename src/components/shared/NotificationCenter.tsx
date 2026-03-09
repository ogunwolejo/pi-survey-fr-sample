"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Bell, Check, CheckCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { cn } from "@/src/lib/utils";

interface Notification {
  id: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
  type?: string;
  entityType?: string;
  entityId?: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function NotificationCenter() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { on } = useSocket();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.get<{ count: number }>("/api/notifications/unread-count");
      setUnreadCount(res.data.count ?? 0);
    } catch {
      // swallow
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<Notification[]>("/api/notifications?limit=20");
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch {
      // swallow
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch unread count on mount + real-time updates via socket
  useEffect(() => {
    fetchUnreadCount();

    const off = on<Notification>("notification:new", (notification) => {
      setUnreadCount((c) => c + 1);
      setNotifications((prev) => [notification, ...prev]);
    });

    return off;
  }, [fetchUnreadCount, on]);

  // Load notifications when panel opens
  useEffect(() => {
    if (open) fetchNotifications();
  }, [open, fetchNotifications]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleNotificationClick = async (n: Notification) => {
    if (!n.readAt) {
      await markRead(n.id);
    }
    setOpen(false);
    if (n.entityType === "order" && n.entityId) {
      router.push(`/orders/${n.entityId}`);
    } else if (n.entityType === "quote" && n.entityId) {
      router.push(`/quotes/${n.entityId}`);
    }
  };

  const markRead = async (id: string) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // swallow
    }
  };

  const markAllRead = async () => {
    setMarkingAllRead(true);
    try {
      await api.put("/api/notifications/read-all");
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((n) => (n.readAt ? n : { ...n, readAt: now }))
      );
      setUnreadCount(0);
    } catch {
      // swallow
    } finally {
      setMarkingAllRead(false);
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "relative flex items-center justify-center w-9 h-9 rounded-lg transition-colors",
          open ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
        aria-label="Notifications"
      >
        <Bell className="h-4.5 w-4.5 h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-[#FF8401] text-white text-[10px] font-bold rounded-full leading-none">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-xs bg-[#FF8401]/10 text-[#FF8401] px-1.5 py-0.5 rounded-full font-semibold">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  disabled={markingAllRead}
                  title="Mark all as read"
                  className="flex items-center gap-1 px-2 py-1 text-xs text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  All read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Notifications list */}
          <div className="max-h-[400px] overflow-y-auto">
            {loading ? (
              <div className="space-y-0">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="px-4 py-3 border-b border-border last:border-0">
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-3/4 bg-muted rounded animate-pulse" />
                      <div className="h-3 w-1/2 bg-muted rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">You&rsquo;re all caught up!</p>
              </div>
            ) : (
              <ul>
                {notifications.map((n) => {
                  const isUnread = !n.readAt;
                  return (
                    <li
                      key={n.id}
                      onClick={() => void handleNotificationClick(n)}
                      className={cn(
                        "group relative flex gap-3 px-4 py-3 border-b border-border last:border-0 transition-colors",
                        isUnread ? "bg-[#FF8401]/5 hover:bg-[#FF8401]/10" : "hover:bg-muted/50",
                        n.entityId && "cursor-pointer"
                      )}
                    >
                      {/* Unread dot */}
                      {isUnread && (
                        <div className="mt-1.5 shrink-0 w-2 h-2 rounded-full bg-[#FF8401]" />
                      )}
                      {!isUnread && <div className="mt-1.5 shrink-0 w-2 h-2" />}

                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium truncate", isUnread ? "text-foreground" : "text-muted-foreground")}>
                          {n.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1">
                          {timeAgo(n.createdAt)}
                        </p>
                      </div>

                      {/* Mark read button */}
                      {isUnread && (
                        <button
                          onClick={(e) => { e.stopPropagation(); void markRead(n.id); }}
                          title="Mark as read"
                          className="shrink-0 mt-1 opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="px-4 py-2.5 border-t border-border text-center">
              <button
                onClick={() => setOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
