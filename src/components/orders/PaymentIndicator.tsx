"use client";

import { Badge } from "@/src/components/ui/badge";

interface PaymentInfoData {
  status: "paid" | "partial" | "unpaid";
  amountPaid: number;
  totalAmount: number;
  percentage: number;
  paymentTermsLabel: string;
}

interface PaymentIndicatorProps {
  paymentInfo: PaymentInfoData | null;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PaymentIndicator({ paymentInfo }: PaymentIndicatorProps) {
  if (!paymentInfo) return null;

  if (paymentInfo.status === "paid") {
    return (
      <Badge
        variant="outline"
        className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800 font-medium text-xs shrink-0"
      >
        Paid {formatCurrency(paymentInfo.amountPaid)} — {paymentInfo.percentage}%
      </Badge>
    );
  }

  if (paymentInfo.status === "partial") {
    return (
      <Badge
        variant="outline"
        className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 font-medium text-xs shrink-0"
      >
        Paid {formatCurrency(paymentInfo.amountPaid)} — {paymentInfo.percentage}%
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="bg-zinc-50 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700 font-medium text-xs shrink-0"
    >
      {paymentInfo.paymentTermsLabel}
    </Badge>
  );
}
