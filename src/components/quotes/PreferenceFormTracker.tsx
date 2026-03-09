"use client";

import { useState } from "react";
import { CheckCircle, Clock, Lock, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { api, ApiClientError } from "@/src/lib/api-client";
import { QuoteStatus } from "@/src/enums/quote-status";

interface PreferenceFormTrackerProps {
  quoteId: string;
  status?: string;
  sentAt?: string | null;
  receivedAt?: string | null;
  onUpdated?: () => void;
}

export function PreferenceFormTracker({
  quoteId,
  status,
  sentAt,
  receivedAt,
  onUpdated,
}: PreferenceFormTrackerProps) {
  const editable = status === QuoteStatus.PENDING_REVIEW;
  const [loading, setLoading] = useState<"sent" | "received" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (action: "sent" | "received") => {
    if (!editable) {
      toast.warning("Status must be \"Pending Review\" to update preference form.", {
        description: "Update the quote status to Pending Review first.",
      });
      return;
    }
    setLoading(action);
    setError(null);
    try {
      await api.patch(`/api/quotes/${quoteId}/preference-form`, { action });
      onUpdated?.();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Update failed");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-medium text-foreground">Preference Form / Table A Checklist</h3>
        {!editable && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            <Lock className="h-3 w-3" />
            Read-only
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        {!sentAt ? (
          <Button
            size="sm"
            variant="outline"
            disabled={loading !== null || !editable}
            onClick={() => handleAction("sent")}
          >
            <Send className="h-3.5 w-3.5 mr-1.5" />
            {loading === "sent" ? "Marking…" : "Mark as Sent to Client"}
          </Button>
        ) : (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Sent{" "}
            {new Date(sentAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </div>
        )}
        {sentAt && !receivedAt && (
          <Button
            size="sm"
            variant="outline"
            disabled={loading !== null || !editable}
            onClick={() => handleAction("received")}
          >
            <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
            {loading === "received" ? "Marking…" : "Mark as Received"}
          </Button>
        )}
        {receivedAt && (
          <div className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400">
            <CheckCircle className="h-4 w-4" />
            Received{" "}
            {new Date(receivedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </div>
        )}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
