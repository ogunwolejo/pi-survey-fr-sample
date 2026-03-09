"use client";

import { useState } from "react";
import { CreditCard, Landmark, FileText, Hash, Clock, User, Receipt } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { InvoicePreviewModal } from "./InvoicePreviewModal";
import { PaymentTimeline } from "./PaymentTimeline";
import type { PaymentDetail } from "@/src/types/payment";

function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  );
}

interface PaymentDetailCardProps {
  payment: PaymentDetail;
}

export function PaymentDetailCard({ payment }: PaymentDetailCardProps) {
  const [invoicePreviewOpen, setInvoicePreviewOpen] = useState(false);
  const methodLabels: Record<string, string> = {
    credit_card: "Credit Card",
    ach: "ACH Transfer",
    check: "Check",
    cash: "Cash",
    other: "Other",
  };

  const sourceLabels: Record<string, string> = {
    quickbooks_payments: "QuickBooks",
    manual: "Manual",
  };

  const typeLabels: Record<string, string> = {
    deposit: "Deposit",
    full: "Full Payment",
    final: "Final Payment",
    refund: "Refund",
  };

  return (
    <div className="bg-card border border-border rounded-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold font-mono">{payment.paymentNumber}</h2>
          <p className="text-sm text-muted-foreground">
            {formatDateTime(payment.paymentDate)}
          </p>
        </div>
        <StatusBadge status={payment.status} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Financial Breakdown
          </h3>
          <div className="bg-muted/30 rounded-lg p-4">
            <Row label="Total Amount" value={<span className="text-base font-bold">{formatCurrency(Number(payment.amount))}</span>} />
            <Row label="Base Amount" value={formatCurrency(payment.baseAmount != null ? Number(payment.baseAmount) : null)} />
            <Row label="Tax" value={formatCurrency(payment.taxAmount != null ? Number(payment.taxAmount) : null)} />
            <Row label="Processing Fee" value={formatCurrency(payment.processingFee != null ? Number(payment.processingFee) : null)} />
            <Row label="Convenience Fee" value={formatCurrency(payment.convenienceFee != null ? Number(payment.convenienceFee) : null)} />
            <Row label="Credit Card Fee" value={formatCurrency(payment.creditCardFee != null ? Number(payment.creditCardFee) : null)} />
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Payment Details
          </h3>
          <div className="bg-muted/30 rounded-lg p-4">
            <Row
              label="Method"
              value={
                <span className="flex items-center gap-1.5">
                  {payment.paymentMethod === "credit_card" && <CreditCard className="h-3.5 w-3.5" />}
                  {payment.paymentMethod === "ach" && <Landmark className="h-3.5 w-3.5" />}
                  {payment.paymentMethod === "check" && <FileText className="h-3.5 w-3.5" />}
                  {methodLabels[payment.paymentMethod] ?? payment.paymentMethod}
                </span>
              }
            />
            {payment.cardBrand && (
              <Row label="Card" value={`${payment.cardBrand} ••${payment.cardLastFour ?? ""}`} />
            )}
            {payment.checkNumber && (
              <Row label="Check #" value={payment.checkNumber} />
            )}
            {payment.bankName && (
              <Row label="Bank" value={payment.bankName} />
            )}
            <Row label="Source" value={sourceLabels[payment.paymentSource] ?? payment.paymentSource} />
            {payment.paymentType && (
              <Row label="Type" value={typeLabels[payment.paymentType] ?? payment.paymentType} />
            )}
            {payment.transactionId && (
              <Row label="Transaction ID" value={<span className="font-mono text-xs">{payment.transactionId}</span>} />
            )}
            {payment.quickbooksPaymentId && (
              <Row label="QB Payment ID" value={<span className="font-mono text-xs">{payment.quickbooksPaymentId}</span>} />
            )}
            {payment.notes && (
              <Row label="Notes" value={payment.notes} />
            )}
            <Row
              label="Recorded By"
              value={
                payment.recordedBy ? (
                  <span className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {payment.recordedBy.name}
                  </span>
                ) : (
                  "—"
                )
              }
            />
          </div>
        </div>
      </div>

      {payment.invoice && (
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
            Invoice
          </h3>
          <div className="bg-muted/30 rounded-lg p-4 space-y-3">
            <Row label="Invoice #" value={<span className="font-mono text-xs">{payment.invoice.invoiceNumber}</span>} />
            <Row label="Status" value={<StatusBadge status={payment.invoice.status} />} />
            {payment.invoice.quickbooksInvoiceId && (
              <Row label="QB Invoice ID" value={<span className="font-mono text-xs">{payment.invoice.quickbooksInvoiceId}</span>} />
            )}
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-2"
              onClick={() => setInvoicePreviewOpen(true)}
            >
              <Receipt className="h-4 w-4 mr-2" />
              View / Download Invoice
            </Button>
          </div>
          <InvoicePreviewModal
            open={invoicePreviewOpen}
            onOpenChange={setInvoicePreviewOpen}
            invoiceId={payment.invoice.id}
            invoiceNumber={payment.invoice.invoiceNumber}
            quickbooksInvoiceId={payment.invoice.quickbooksInvoiceId}
          />
        </div>
      )}

      <PaymentTimeline payment={payment} />
    </div>
  );
}
