"use client";

import { format } from "date-fns";
import { Clock, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import type { PaymentDetail } from "@/src/types/payment";

interface PaymentTimelineProps {
  payment: Pick<
    PaymentDetail,
    "createdAt" | "completedAt" | "failedAt" | "failureReason" | "status" | "paymentSource"
  >;
}

interface TimelineEntry {
  icon: React.ReactNode;
  label: string;
  timestamp: string;
  detail?: string;
  color: string;
}

function formatTimestamp(iso: string): string {
  return format(new Date(iso), "MMM d, yyyy 'at' h:mm a");
}

export function PaymentTimeline({ payment }: PaymentTimelineProps) {
  const isQB = payment.paymentSource === "quickbooks_payments";

  if (!isQB && !payment.completedAt && !payment.failedAt) {
    return null;
  }

  const entries: TimelineEntry[] = [];

  entries.push({
    icon: <Clock className="h-4 w-4" />,
    label: isQB ? "Payment Initiated" : "Payment Created",
    timestamp: formatTimestamp(payment.createdAt),
    color: "text-blue-600",
  });

  if (payment.completedAt) {
    entries.push({
      icon: <CheckCircle className="h-4 w-4" />,
      label: "Payment Completed",
      timestamp: formatTimestamp(payment.completedAt),
      color: "text-emerald-600",
    });
  }

  if (payment.failedAt) {
    entries.push({
      icon: <XCircle className="h-4 w-4" />,
      label: "Payment Failed",
      timestamp: formatTimestamp(payment.failedAt),
      detail: payment.failureReason ?? undefined,
      color: "text-red-600",
    });
  }

  if (payment.status === "pending" && !payment.completedAt && !payment.failedAt) {
    entries.push({
      icon: <AlertTriangle className="h-4 w-4" />,
      label: "Awaiting Payment",
      timestamp: "Pending",
      detail: "Waiting for QuickBooks payment confirmation",
      color: "text-amber-600",
    });
  }

  return (
    <div className="space-y-0">
      <h4 className="text-sm font-medium mb-3">Payment Timeline</h4>
      <div className="relative">
        {entries.map((entry, idx) => (
          <div key={idx} className="flex gap-3 pb-4 last:pb-0">
            <div className="flex flex-col items-center">
              <div className={`${entry.color} shrink-0`}>{entry.icon}</div>
              {idx < entries.length - 1 && (
                <div className="w-px h-full bg-border mt-1" />
              )}
            </div>
            <div className="min-w-0 pb-1">
              <p className="text-sm font-medium">{entry.label}</p>
              <p className="text-xs text-muted-foreground">{entry.timestamp}</p>
              {entry.detail && (
                <p className="text-xs text-muted-foreground mt-0.5">{entry.detail}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
