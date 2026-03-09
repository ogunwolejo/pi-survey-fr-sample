import { CreditCard, DollarSign, Info } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";

import type { ProposalData } from "./types";

interface ProposalPaymentSectionProps {
  payment: ProposalData["payment"];
  totalPrice: number;
}

function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function formatPaymentTerms(terms: string, required: boolean): string {
  if (!required) return "Payment on Completion";

  switch (terms) {
    case "pre_pay":
      return "Full Payment Due Before Service";
    case "fifty_fifty":
      return "50/50 Split (50% Deposit, 50% on Completion)";
    case "full_with_discount":
      return "Pay in Full (5% Early Payment Discount)";
    case "post_closing":
      return "Payment Due at Closing";
    case "net_30":
      return "Net 30 Days";
    case "net_60":
      return "Net 60 Days";
    default:
      return terms.replace(/_/g, " ");
  }
}

export function ProposalPaymentSection({
  payment,
  totalPrice,
}: ProposalPaymentSectionProps) {
  const remainingBalance =
    payment.required && payment.depositPercentage > 0 && payment.depositPercentage < 100
      ? totalPrice - payment.depositAmount
      : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
            <CreditCard className="size-4 text-[#FF8401]" />
          </div>
          <CardTitle className="text-lg">Payment Information</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
              <DollarSign className="size-4 text-[#FF8401]" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 uppercase tracking-wider">Total Price</p>
              <p className="text-sm font-semibold text-zinc-900">
                {formatCurrency(totalPrice)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
              <CreditCard className="size-4 text-[#FF8401]" />
            </div>
            <div>
              <p className="text-xs text-zinc-400 uppercase tracking-wider">Payment Terms</p>
              <p className="text-sm text-zinc-900">
                {formatPaymentTerms(payment.terms, payment.required)}
              </p>
            </div>
          </div>

          {payment.required && payment.depositPercentage > 0 && payment.depositPercentage < 100 && (
            <div className="bg-orange-50/60 border border-orange-100 rounded-lg px-4 py-3">
              <p className="text-sm text-zinc-700">
                <span className="font-semibold">Deposit Due:</span>{" "}
                {formatCurrency(payment.depositAmount)} ({payment.depositPercentage}%)
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Remaining balance of {formatCurrency(remainingBalance)} due on completion
              </p>
            </div>
          )}

          {payment.required && payment.depositPercentage >= 100 && (
            <div className="bg-orange-50/60 border border-orange-100 rounded-lg px-4 py-3">
              <p className="text-sm text-zinc-700">
                <span className="font-semibold">Amount Due:</span>{" "}
                {formatCurrency(payment.depositAmount)}
              </p>
            </div>
          )}
        </div>

        {!payment.required && (
          <div className="flex gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <Info className="size-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-700 leading-relaxed">
              No upfront payment is required. Payment will be due after the survey work has been completed.
            </p>
          </div>
        )}

        <p className="text-xs text-zinc-400">
          Credit card payments include a {(payment.processingFee.cardRate * 100).toFixed(0)}% processing fee.
          ACH payments have no additional fee.
        </p>
      </CardContent>
    </Card>
  );
}
