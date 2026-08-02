"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import {
  DollarSign,
  CreditCard,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { useJobPayments } from "@/src/hooks/usePayments";
import { usePaymentSocket } from "@/src/hooks/usePaymentSocket";
import { CollectPaymentModal } from "./CollectPaymentModal";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface JobPaymentSectionProps {
  jobId: string;
}

export function JobPaymentSection({ jobId }: JobPaymentSectionProps) {
  const { data, loading, refetch } = useJobPayments(jobId);
  const [collectOpen, setCollectOpen] = useState(false);

  const handlePaymentEvent = useCallback(() => {
    refetch();
  }, [refetch]);

  usePaymentSocket({
    jobId,
    orderId: data?.orderId,
    onPaymentCreated: handlePaymentEvent,
    onStatusChanged: handlePaymentEvent,
    onBalanceUpdated: handlePaymentEvent,
  });

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
    );
  }

  if (!data) return null;

  const paidPercentage =
    data.price > 0 ? Math.min(100, (data.amountPaid / data.price) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Balance Summary */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Payment Summary
            </h3>
            <Link
              href={`/orders/${data.orderId}`}
              className="text-xs text-primary hover:underline"
            >
              via {data.orderNumber}
            </Link>
          </div>
          {data.fullyPaid && (
            <Badge className="bg-green-100 text-green-800 border-green-300 dark:bg-green-900 dark:text-green-200 dark:border-green-700 gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Fully Paid
            </Badge>
          )}
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Order Total</p>
              <p className="text-lg font-bold tabular-nums">
                {formatCurrency(data.price)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Amount Paid</p>
              <p className="text-lg font-bold tabular-nums text-green-600 dark:text-green-400">
                {formatCurrency(data.amountPaid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Balance</p>
              <p
                className={`text-lg font-bold tabular-nums ${
                  data.balanceRemaining > 0
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-green-600 dark:text-green-400"
                }`}
              >
                {formatCurrency(data.balanceRemaining)}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-1">
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  data.fullyPaid ? "bg-green-500" : "bg-blue-500"
                }`}
                style={{ width: `${paidPercentage}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-right">
              {paidPercentage.toFixed(0)}% collected
            </p>
          </div>

          {data.canCollectPayment && !data.fullyPaid && (
            <Button
              onClick={() => setCollectOpen(true)}
              className="w-full"
              size="sm"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Collect Payment
            </Button>
          )}
        </div>
      </div>

      {/* Payment Records */}
      {data.payments.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center gap-2">
            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Payment Records ({data.payments.length})
            </h3>
          </div>
          <div className="divide-y divide-border">
            {data.payments.map((pmt) => (
              <Link
                key={pmt.id}
                href={`/payments/${pmt.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium">
                        {pmt.paymentNumber}
                      </span>
                      <StatusBadge status={pmt.status} className="text-[10px]" />
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(pmt.paymentDate)} ·{" "}
                      {pmt.paymentMethod.replace(/_/g, " ")}
                      {pmt.cardBrand && pmt.cardLastFour
                        ? ` · ${pmt.cardBrand} ····${pmt.cardLastFour}`
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold tabular-nums">
                    {formatCurrency(pmt.baseAmount ?? pmt.amount)}
                  </span>
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <CollectPaymentModal
        open={collectOpen}
        onOpenChange={setCollectOpen}
        orderId={data.orderId}
        jobId={jobId}
        balanceRemaining={data.balanceRemaining}
        onSuccess={refetch}
      />
    </div>
  );
}
