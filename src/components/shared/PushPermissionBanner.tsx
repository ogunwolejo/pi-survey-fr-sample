"use client";

import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";
import { usePushSubscription } from "@/src/hooks/usePushSubscription";

const DISMISSED_KEY = "pi_push_banner_dismissed";

export function PushPermissionBanner() {
  const { isSupported, permission, isSubscribed, isLoading, subscribe } = usePushSubscription();
  const [dismissed, setDismissed] = useState(true); // start hidden to avoid flash

  useEffect(() => {
    const wasDismissed = localStorage.getItem(DISMISSED_KEY) === "true";
    setDismissed(wasDismissed);
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, "true");
    setDismissed(true);
  };

  const handleEnable = async () => {
    const success = await subscribe();
    if (success) {
      localStorage.setItem(DISMISSED_KEY, "true");
      setDismissed(true);
    }
  };

  if (!isSupported || permission !== "default" || isSubscribed || dismissed) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 bg-[#FF8401]/10 border-b border-[#FF8401]/20 text-sm">
      <Bell className="h-4 w-4 shrink-0 text-[#FF8401]" />
      <span className="flex-1 text-foreground">
        Enable push notifications to get instant alerts for new orders.
      </span>
      <button
        onClick={handleEnable}
        disabled={isLoading}
        className="shrink-0 px-3 py-1 bg-[#FF8401] text-white text-xs font-semibold rounded-md hover:bg-[#FF8401]/90 disabled:opacity-50 transition-colors"
      >
        {isLoading ? "Enabling…" : "Enable"}
      </button>
      <button
        onClick={handleDismiss}
        className="shrink-0 p-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors"
        aria-label="Dismiss"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
