"use client";

import Link from "next/link";
import {
  CreditCard,
  Landmark,
  ExternalLink,
  Receipt,
  BanknoteIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Separator } from "@/src/components/ui/separator";
import { Skeleton } from "@/src/components/ui/skeleton";

interface PaymentRecord {
  id: string;
  baseAmount: number | null;
  taxAmount: number | null;
  processingFee: number | null;
  amount: number;
  paymentMethod: string;
  cardBrand?: string | null;
  cardLastFour?: string | null;
  transactionId?: string | null;
  paymentType?: string | null;
  paymentSource: string;
  orderId?: string | null;
  quoteId?: string | null;
  createdAt: string;
}

interface PaymentRecordCardProps {
  payment: PaymentRecord;
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(amount: number | null): string {
  if (amount === null || amount === undefined) return "—";
  return currencyFormatter.format(amount);
}

function PaymentTypeBadge({ paymentType }: { paymentType: string | null | undefined }) {
  if (paymentType === "full") {
    return (
      <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800">
        Full Payment
      </Badge>
    );
  }
  if (paymentType === "deposit") {
    return (
      <Badge className="bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800">
        Deposit
      </Badge>
    );
  }
  return <Badge variant="secondary">Payment</Badge>;
}

function PaymentMethodDisplay({ method, cardBrand, cardLastFour }: {
  method: string;
  cardBrand?: string | null;
  cardLastFour?: string | null;
}) {
  if (method === "credit_card") {
    const brandDisplay = cardBrand
      ? cardBrand.charAt(0).toUpperCase() + cardBrand.slice(1)
      : "Card";
    const lastFour = cardLastFour ? ` ••••${cardLastFour}` : "";
    return (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
        {brandDisplay}{lastFour}
      </span>
    );
  }
  if (method === "ach") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm">
        <Landmark className="h-3.5 w-3.5 text-muted-foreground" />
        ACH Bank Transfer
      </span>
    );
  }
  return <span className="text-sm capitalize">{method.replace(/_/g, " ")}</span>;
}

export function PaymentRecordCardEmpty() {
  return (
    <Card className="py-4">
      <CardHeader className="pb-0">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-muted-foreground" />
          <CardTitle className="text-sm">Payment Record</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center py-6 text-center">
          <BanknoteIcon className="h-8 w-8 text-muted-foreground/40 mb-2" />
          <p className="text-sm text-muted-foreground">No payments recorded</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function PaymentRecordCardSkeleton() {
  return (
    <Card className="py-4">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Separator />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-4 w-12" />
          </div>
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-14" />
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-20" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PaymentRecordCard({ payment }: PaymentRecordCardProps) {
  const paymentDate = new Date(payment.createdAt);

  return (
    <Card className="py-4">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Payment Record</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {payment.paymentSource === "quickbooks_payments" && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal text-muted-foreground">
                QB
              </Badge>
            )}
            <PaymentTypeBadge paymentType={payment.paymentType} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Payment method */}
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted-foreground">Method</span>
          <PaymentMethodDisplay
            method={payment.paymentMethod}
            cardBrand={payment.cardBrand}
            cardLastFour={payment.cardLastFour}
          />
        </div>

        <Separator />

        {/* Financial breakdown */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Base amount</span>
            <span>{payment.baseAmount !== null ? formatCurrency(payment.baseAmount) : "—"}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Tax</span>
            <span>{payment.taxAmount !== null ? formatCurrency(payment.taxAmount) : "N/A"}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Processing fee</span>
            <span>{payment.processingFee !== null ? formatCurrency(payment.processingFee) : "No fee"}</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4 text-sm font-semibold">
            <span>Total charged</span>
            <span>{formatCurrency(payment.amount)}</span>
          </div>
        </div>

        <Separator />

        {/* Transaction ID */}
        {payment.transactionId && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Transaction ID</span>
            <span className="font-mono text-xs text-foreground truncate max-w-[200px]">
              {payment.transactionId}
            </span>
          </div>
        )}

        {/* Payment date */}
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted-foreground">Date</span>
          <span>
            {paymentDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
            at{" "}
            {paymentDate.toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
            })}
          </span>
        </div>

        {/* Linked order */}
        {payment.orderId && (
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Order</span>
            <Link
              href={`/orders/${payment.orderId}`}
              className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
            >
              Order #{payment.orderId.slice(0, 8)}
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
