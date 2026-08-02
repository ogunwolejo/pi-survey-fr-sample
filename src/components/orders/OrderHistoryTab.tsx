"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { formatDistanceToNow, format } from "date-fns";
import { ChevronDown, ChevronRight, User, Settings } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { api, ApiClientError } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { OrderStatus } from "@/src/enums/order-status";
import {
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  PRIORITY_OPTIONS_ALL,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
  type SelectOption,
} from "@/src/components/shared/form-constants";

const FIELD_LABELS: Record<string, string> = {
  status: "Status",
  price: "Price",
  surveyType: "Survey Type",
  orderType: "Order Type",
  propertyType: "Property Type",
  propertyCountry: "Country",
  propertyAddressLine1: "Property Address Line 1",
  propertyAddressLine2: "Property Address Line 2",
  propertyCity: "City",
  propertyState: "State",
  propertyZip: "ZIP Code",
  pin: "PIN",
  additionalPins: "Additional PINs",
  closingDate: "Closing Date",
  dueDate: "Due Date",
  dropDeadDate: "Drop Dead Date",
  internalClosingDate: "Internal Closing Date",
  onsiteContactFirstName: "Onsite Contact First Name",
  onsiteContactLastName: "Onsite Contact Last Name",
  onsiteContactPhone: "Onsite Contact Phone",
  lockedGates: "Locked Gates",
  deliveryPreference: "Delivery Preference",
  legalDescription: "Legal Description",
  priority: "Priority",
  team: "Team",
  referralSource: "Referral Source",
  paymentTerms: "Payment Terms",
  internalNotes: "Internal Notes",
  isRush: "Rush",
  suppressClientEmails: "Suppress Client Emails",
};

const ENUM_VALUE_OPTIONS: Record<string, readonly { value: string; label: string }[]> = {
  surveyType: SURVEY_TYPE_OPTIONS,
  propertyCountry: COUNTY_OPTIONS,
  propertyType: PROPERTY_TYPE_OPTIONS,
  deliveryPreference: DELIVERY_PREFERENCE_OPTIONS,
  priority: PRIORITY_OPTIONS_ALL,
  lockedGates: LOCKED_GATES_OPTIONS,
  paymentTerms: PAYMENT_TERMS_OPTIONS,
  team: TEAM_OPTIONS,
  status: [
    { value: OrderStatus.DRAFT, label: "Draft" },
    { value: OrderStatus.PENDING_CONTRACT, label: "Pending Contract" },
    { value: OrderStatus.PENDING_PAYMENT, label: "Pending Payment" },
    { value: OrderStatus.RESEARCH_QUEUED, label: "Research Queued" },
    { value: OrderStatus.RESEARCH_IN_PROGRESS, label: "Research In Progress" },
    { value: OrderStatus.RESEARCH_COMPLETE, label: "Research Complete" },
    { value: OrderStatus.READY_FOR_FIELD, label: "Ready for Field" },
  ],
};

function humanFieldName(field: string): string {
  return FIELD_LABELS[field] ?? field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).trim();
}

function humanValue(field: string, raw: unknown): string {
  if (raw === null || raw === undefined) return "—";
  if (typeof raw === "boolean") return raw ? "Yes" : "No";
  if (Array.isArray(raw)) {
    if (raw.length === 0) return "—";
    const options = ENUM_VALUE_OPTIONS[field] as readonly SelectOption[] | undefined;
    if (options) {
      return raw.map((v) => options.find((o) => o.value === String(v))?.label ?? String(v)).join(", ");
    }
    return raw.join(", ");
  }
  const options = ENUM_VALUE_OPTIONS[field] as readonly SelectOption[] | undefined;
  if (options) {
    const match = options.find((o) => o.value === String(raw));
    if (match) return match.label;
  }
  return String(raw);
}

function humanizeSummary(
  summary: string,
  changes?: Record<string, { old: unknown; new: unknown }>,
): string {
  if (!changes || Object.keys(changes).length === 0) return summary;
  const readableFields = Object.keys(changes).map(humanFieldName);
  const prefix = summary.split(":")[0];
  if (prefix && summary.includes(":")) {
    return `${prefix}: ${readableFields.join(", ")}`;
  }
  return summary;
}

interface AuditEntry {
  id: string;
  action: string;
  userId: string | null;
  userName: string;
  user?: { id: string; name: string } | null;
  changedAt: string;
  changeSummary: string;
  changes: Record<string, { old: unknown; new: unknown }>;
  source: string;
}

interface OrderHistoryTabProps {
  orderId: string;
}

export function OrderHistoryTab({ orderId }: OrderHistoryTabProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const { on, emit, onReconnect } = useSocket();
  const refetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchHistory = useCallback(
    async (pageNum: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<AuditEntry[]>(
          `/api/audit/order/${orderId}?page=${pageNum}&limit=25`
        );
        const feedEntries = (res.data as AuditEntry[] | undefined) ?? [];
        if (pageNum === 1) {
          setEntries(feedEntries);
        } else {
          setEntries((prev) => [...prev, ...feedEntries]);
        }
        setTotal(res.meta?.total ?? 0);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : "Failed to load history");
      } finally {
        setLoading(false);
      }
    },
    [orderId]
  );

  const debouncedRefetch = useCallback(() => {
    if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
    refetchTimerRef.current = setTimeout(() => {
      void fetchHistory(1);
    }, 500);
  }, [fetchHistory]);

  useEffect(() => {
    void fetchHistory(1);
  }, [fetchHistory]);

  useEffect(() => {
    emit("join:order", orderId);

    const removeHistoryListener = on<AuditEntry>("order:history:new", (entry) => {
      setEntries((prev) => {
        if (prev.some((e) => e.id === entry.id)) return prev;
        return [entry, ...prev];
      });
      setTotal((prev) => prev + 1);
    });

    const removeReconnectListener = onReconnect(() => {
      emit("join:order", orderId);
      void fetchHistory(1);
    });

    return () => {
      removeHistoryListener();
      removeReconnectListener();
      if (refetchTimerRef.current) clearTimeout(refetchTimerRef.current);
    };
  }, [orderId, on, emit, onReconnect, fetchHistory, debouncedRefetch]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    void fetchHistory(nextPage);
  };

  if (loading && entries.length === 0) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-destructive py-4">{error}</p>;
  }

  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">No history yet</p>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => {
        const isSystem = !entry.userId;
        const isExpanded = expandedIds.has(entry.id);
        const changeFields = Object.entries(entry.changes ?? {});

        return (
          <div
            key={entry.id}
            className="border border-border rounded-lg overflow-hidden bg-card"
          >
            <button
              type="button"
              className="w-full flex items-start gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
              onClick={() => changeFields.length > 0 && toggleExpand(entry.id)}
            >
              <div className="mt-0.5 shrink-0">
                {isSystem ? (
                  <Settings className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <User className="h-4 w-4 text-foreground" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium">
                    {isSystem ? "System" : (entry.user?.name ?? entry.userName)}
                  </span>
                  <Badge variant="outline" className="text-xs">
                    {entry.action}
                  </Badge>
                  <span
                    className="text-xs text-muted-foreground"
                    title={format(new Date(entry.changedAt), "PPpp")}
                  >
                    {formatDistanceToNow(new Date(entry.changedAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-0.5 truncate">
                  {humanizeSummary(entry.changeSummary, entry.changes)}
                </p>
              </div>
              {changeFields.length > 0 && (
                <div className="shrink-0 mt-0.5">
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              )}
            </button>

            {isExpanded && changeFields.length > 0 && (
              <div className="border-t border-border bg-muted/30 p-4 space-y-3">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left font-medium pb-2 w-1/4">Field</th>
                      <th className="text-left font-medium pb-2 w-[37.5%]">Before</th>
                      <th className="text-left font-medium pb-2 w-[37.5%]">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {changeFields.map(([field, diff]) => (
                      <tr key={field}>
                        <td className="py-1.5 text-muted-foreground">{humanFieldName(field)}</td>
                        <td className="py-1.5 text-destructive/80 line-through">
                          {humanValue(field, diff.old)}
                        </td>
                        <td className="py-1.5 text-green-600 dark:text-green-400">
                          {humanValue(field, diff.new)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-muted-foreground border-t border-border/50 pt-2">
                  Changed by{" "}
                  <span className="font-medium text-foreground/70">
                    {isSystem ? "System" : (entry.user?.name ?? entry.userName)}
                  </span>
                  {" · "}
                  <span title={format(new Date(entry.changedAt), "PPpp")}>
                    {format(new Date(entry.changedAt), "MMM d, yyyy 'at' h:mm a")}
                  </span>
                </p>
              </div>
            )}
          </div>
        );
      })}

      {entries.length < total && (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          disabled={loading}
          onClick={loadMore}
        >
          {loading ? "Loading…" : `Load more (${total - entries.length} remaining)`}
        </Button>
      )}
    </div>
  );
}
