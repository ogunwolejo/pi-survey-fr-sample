"use client";

import Link from "next/link";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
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

interface RelatedPaymentsProps {
  payments: RelatedPayment[];
}

export function RelatedPayments({ payments }: RelatedPaymentsProps) {
  if (payments.length === 0) return null;

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
        Related Payments ({payments.length})
      </h3>
      <div className="divide-y divide-border">
        {payments.map((p) => (
          <Link
            key={p.id}
            href={`/payments/${p.id}`}
            className="flex items-center justify-between py-3 hover:bg-muted/30 -mx-2 px-2 rounded transition-colors"
          >
            <div className="flex items-center gap-4">
              <span className="font-mono text-sm font-medium">
                {p.paymentNumber}
              </span>
              <span className="text-sm text-muted-foreground">
                {formatDate(p.paymentDate)}
              </span>
              <StatusBadge status={p.status} />
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {p.invoice?.invoiceNumber ?? "—"}
              </span>
              <span className="font-semibold tabular-nums">
                {formatCurrency(Number(p.amount))}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
