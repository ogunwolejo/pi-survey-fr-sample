"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";
import { Badge } from "@/src/components/ui/badge";
import type { RelatedPayment } from "@/src/types/payment";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface FullyPaidBadgeProps {
  fullyPaid: boolean;
  orderPrice: number;
  orderTotalPaid: number;
  relatedPayments?: RelatedPayment[];
  currentPaymentId?: string;
}

export function FullyPaidBadge({
  fullyPaid,
  orderPrice,
  orderTotalPaid,
  relatedPayments = [],
  currentPaymentId,
}: FullyPaidBadgeProps) {
  const [expanded, setExpanded] = useState(false);

  if (!fullyPaid) return null;

  const overpaid = orderTotalPaid > orderPrice;
  const overpayAmount = orderTotalPaid - orderPrice;
  const allPayments = relatedPayments;
  const isSinglePayment = allPayments.length === 0;

  return (
    <div className="bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
          <Badge className="bg-green-100 text-green-800 border-green-300 dark:bg-green-900 dark:text-green-200 dark:border-green-700">
            {isSinglePayment ? "Full Payment" : "Fully Paid"}
          </Badge>
          <span className="text-sm font-semibold text-green-800 dark:text-green-200">
            {formatCurrency(orderPrice)}
          </span>
        </div>

        {!isSinglePayment && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-sm text-green-700 dark:text-green-300 hover:underline flex items-center gap-1"
          >
            {expanded ? "Hide" : "Show"} breakdown
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {overpaid && (
        <div className="mt-2 flex items-center gap-2 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm font-medium">
            Overpaid by {formatCurrency(overpayAmount)} — flagged for reconciliation
          </span>
        </div>
      )}

      {expanded && allPayments.length > 0 && (
        <div className="mt-3 divide-y divide-green-200 dark:divide-green-800">
          {allPayments.map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between py-2 text-sm ${p.id === currentPaymentId ? "font-semibold" : ""}`}
            >
              <div className="flex items-center gap-3">
                <span className="font-mono">{p.paymentNumber}</span>
                <span className="text-muted-foreground">{formatDate(p.paymentDate)}</span>
                <span className="text-muted-foreground capitalize">
                  {p.paymentMethod.replace("_", " ")}
                </span>
              </div>
              <span className="tabular-nums">{formatCurrency(Number(p.amount))}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
