"use client";

import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { usePaymentDetail } from "@/src/hooks/usePayments";
import { usePaymentSocket } from "@/src/hooks/usePaymentSocket";
import { PaymentDetailCard } from "@/src/components/payments/PaymentDetailCard";
import { PaymentEntityCards } from "@/src/components/payments/PaymentEntityCards";
import { RelatedPayments } from "@/src/components/payments/RelatedPayments";
import { FullyPaidBadge } from "@/src/components/payments/FullyPaidBadge";
import { Button } from "@/src/components/ui/button";

export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: payment, loading, error, refetch } = usePaymentDetail(id ?? null);

  usePaymentSocket({
    orderId: payment?.order?.id,
    onStatusChanged: () => refetch(),
    onBalanceUpdated: () => refetch(),
  });

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded bg-muted animate-pulse" />
        <div className="h-64 rounded-lg bg-muted animate-pulse" />
        <div className="h-20 rounded-lg bg-muted animate-pulse" />
      </div>
    );
  }

  if (error || !payment) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">{error ?? "Payment not found"}</p>
        <Button variant="outline" className="mt-4" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push("/payments")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {payment.paymentNumber}
          </h1>
          <p className="text-sm text-muted-foreground">Payment Detail</p>
        </div>
      </div>

      <FullyPaidBadge
        fullyPaid={payment.fullyPaid}
        orderPrice={payment.orderPrice}
        orderTotalPaid={payment.orderTotalPaid}
        relatedPayments={payment.relatedPayments}
        currentPaymentId={payment.id}
      />

      <PaymentDetailCard payment={payment} />

      <PaymentEntityCards payment={payment} />

      <RelatedPayments payments={payment.relatedPayments} />
    </div>
  );
}
