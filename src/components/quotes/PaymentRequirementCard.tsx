"use client";

import { CheckCircle2, MinusCircle, DollarSign } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";

export function PaymentRequirementCardSkeleton() {
  return (
    <Card className="py-4">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-48" />
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
        </div>
      </CardContent>
    </Card>
  );
}

interface PaymentRequirementCardProps {
  paymentRequired: boolean | null;
  paymentRequiredReason: string | null;
  paymentTerms: string | null;
  price: number;
}

const PAYMENT_TERMS_DISPLAY: Record<string, string> = {
  pre_pay: "Pre-pay",
  fifty_fifty: "50/50",
  full_with_discount: "Full w/ Discount",
  post_closing: "After Completion of Work",
};

function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function PaymentRequirementCard({
  paymentRequired,
  paymentRequiredReason,
  paymentTerms,
  price,
}: PaymentRequirementCardProps) {
  const isRequired = paymentRequired === true;

  return (
    <Card className="py-4">
      <CardHeader className="pb-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm">Payment</CardTitle>
          </div>
          {paymentRequired !== null && (
            isRequired ? (
              <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800">
                <CheckCircle2 className="h-3 w-3" />
                Required
              </Badge>
            ) : (
              <Badge variant="secondary">
                <MinusCircle className="h-3 w-3" />
                Not Required
              </Badge>
            )
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {paymentRequiredReason && (
          <p className="text-sm text-muted-foreground">{paymentRequiredReason}</p>
        )}

        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted-foreground">Terms</span>
          {paymentTerms ? (
            <Badge variant="outline" className="font-normal">
              {PAYMENT_TERMS_DISPLAY[paymentTerms] ?? paymentTerms}
            </Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-muted-foreground">Quote Price</span>
          <span className="font-medium text-foreground">{formatCurrency(price)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
