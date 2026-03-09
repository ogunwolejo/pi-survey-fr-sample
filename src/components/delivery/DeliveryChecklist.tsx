"use client";

import { useState } from "react";
import { CheckCircle2, Circle, RotateCcw, Loader2 } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import { api } from "@/src/lib/api-client";
import { cn } from "@/src/lib/utils";

export interface ChecklistItem {
  id: string;
  label: string;
  description?: string;
  required: boolean;
  confirmedAt?: string | null;
  confirmedBy?: string | null;
  systemConfirmed?: boolean;
}

interface DeliveryChecklistProps {
  orderId: string;
  items: ChecklistItem[];
  onUpdate?: (items: ChecklistItem[]) => void;
}

export function DeliveryChecklist({ orderId, items: initialItems, onUpdate }: DeliveryChecklistProps) {
  const [items, setItems] = useState<ChecklistItem[]>(initialItems);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirm = async (item: ChecklistItem) => {
    const action = item.confirmedAt ? "undo" : "confirm";
    setLoadingId(item.id);
    setError(null);
    try {
      await api.put(`/api/delivery/${orderId}/items/${item.id}/${action}`);
      const updated = items.map((i) =>
        i.id === item.id
          ? {
              ...i,
              confirmedAt: action === "confirm" ? new Date().toISOString() : null,
              confirmedBy: action === "confirm" ? "You" : null,
            }
          : i
      );
      setItems(updated);
      onUpdate?.(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoadingId(null);
    }
  };

  const completedCount = items.filter((i) => i.confirmedAt).length;
  const progress = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-[#FF8401] rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
          {completedCount}/{items.length}
        </span>
      </div>

      {error && (
        <p className="text-xs text-destructive bg-destructive/10 rounded px-3 py-2">{error}</p>
      )}

      {/* Stepper */}
      <div className="relative">
        {/* Vertical connector line */}
        <div className="absolute left-5 top-6 bottom-6 w-px bg-border" />

        <ol className="space-y-1">
          {items.map((item, idx) => {
            const isDone = Boolean(item.confirmedAt);
            const isLoading = loadingId === item.id;
            const isBlockedByRequired = item.required
              ? false
              : items
                  .slice(0, idx)
                  .some((prev) => prev.required && !prev.confirmedAt);

            return (
              <li
                key={item.id}
                className={cn(
                  "relative flex gap-4 rounded-xl p-3 transition-colors",
                  isDone ? "bg-green-50 dark:bg-green-950/20" : "bg-card border border-border",
                  isBlockedByRequired && "opacity-50 pointer-events-none"
                )}
              >
                {/* Step icon */}
                <div className="relative z-10 shrink-0 mt-0.5">
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 text-[#FF8401] animate-spin" />
                  ) : isDone ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            isDone ? "text-green-700 dark:text-green-300 line-through" : "text-foreground"
                          )}
                        >
                          {item.label}
                        </span>
                        {item.required && !isDone && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-orange-300 text-orange-600">
                            Required
                          </Badge>
                        )}
                        {item.systemConfirmed && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-muted text-muted-foreground">
                            System
                          </Badge>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                      )}
                      {isDone && item.confirmedAt && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {item.confirmedBy ?? "System"} ·{" "}
                          {new Date(item.confirmedAt).toLocaleString()}
                        </p>
                      )}
                    </div>

                    {/* Action button */}
                    {!item.systemConfirmed && (
                      <button
                        onClick={() => confirm(item)}
                        disabled={isLoading || isBlockedByRequired}
                        className={cn(
                          "shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50",
                          isDone
                            ? "bg-muted text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            : "bg-[#FF8401] text-white hover:bg-[#e67700]"
                        )}
                      >
                        {isDone ? (
                          <>
                            <RotateCcw className="h-3 w-3" />
                            Undo
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Confirm
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {completedCount === items.length && items.length > 0 && (
        <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400 font-medium bg-green-50 dark:bg-green-950/20 rounded-lg px-4 py-3">
          <CheckCircle2 className="h-4 w-4" />
          All delivery steps complete
        </div>
      )}
    </div>
  );
}
