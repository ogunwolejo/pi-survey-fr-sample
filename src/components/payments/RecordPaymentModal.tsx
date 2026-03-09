"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/src/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { Button } from "@/src/components/ui/button";
import { api, ApiClientError } from "@/src/lib/api-client";

const CREDIT_CARD_FEE_RATE = 0.03;

type PaymentMethod = "credit_card" | "ach" | "check" | "cash" | "other";

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: "credit_card", label: "Credit Card" },
  { value: "ach", label: "ACH / Bank Transfer" },
  { value: "check", label: "Check" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

interface RecordPaymentModalProps {
  open: boolean;
  onClose: () => void;
  invoiceId: string;
  invoiceNumber: string;
  balanceDue: number;
  onSuccess?: () => void;
}

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(n);
}

export function RecordPaymentModal({
  open,
  onClose,
  invoiceId,
  invoiceNumber,
  balanceDue,
  onSuccess,
}: RecordPaymentModalProps) {
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split("T")[0] ?? ""
  );
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    setAmount("");
    setPaymentMethod("");
    setPaymentDate(new Date().toISOString().split("T")[0] ?? "");
    setReferenceNumber("");
    setNotes("");
    setError(null);
    onClose();
  }

  const parsedAmount = parseFloat(amount) || 0;
  const isCreditCard = paymentMethod === "credit_card";
  const creditCardFee = isCreditCard
    ? Math.round(parsedAmount * CREDIT_CARD_FEE_RATE * 100) / 100
    : 0;
  const balanceAfter = Math.max(0, balanceDue - parsedAmount);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentMethod || parsedAmount <= 0) {
      setError("Payment method and a valid amount are required");
      return;
    }
    if (!paymentDate) {
      setError("Payment date is required");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/api/invoices/${invoiceId}/payments`, {
        amount: parsedAmount,
        paymentMethod,
        paymentDate,
        ...(referenceNumber.trim() ? { referenceNumber: referenceNumber.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      onSuccess?.();
      handleClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record Payment — {invoiceNumber}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-1">
          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* Balance due */}
          <div className="rounded-lg bg-muted/50 border border-border px-4 py-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Balance Due
            </p>
            <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
              {fmt(balanceDue)}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="payment-amount">Amount *</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                $
              </span>
              <Input
                id="payment-amount"
                type="number"
                step="0.01"
                min="0.01"
                max={balanceDue + 0.01}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-7"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="payment-method">Payment Method *</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
            >
              <SelectTrigger id="payment-method" className="w-full">
                <SelectValue placeholder="Select method…" />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHOD_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Credit card fee notice */}
          {isCreditCard && parsedAmount > 0 && (
            <div className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2.5 text-sm text-amber-800 dark:bg-amber-950 dark:border-amber-800 dark:text-amber-300">
              <span className="font-medium">3% credit card processing fee</span> of{" "}
              <span className="font-semibold tabular-nums">{fmt(creditCardFee)}</span> will
              be applied to this payment.
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="payment-date">Payment Date *</Label>
            <Input
              id="payment-date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reference-number">Reference / Check # </Label>
            <Input
              id="reference-number"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Check number, transaction ID, etc."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="payment-notes">Notes</Label>
            <Textarea
              id="payment-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes about this payment…"
              rows={2}
              className="resize-none"
            />
          </div>

          {/* Balance after payment preview */}
          {parsedAmount > 0 && (
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Payment Summary
              </p>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Payment amount</span>
                <span className="tabular-nums font-medium">{fmt(parsedAmount)}</span>
              </div>
              {isCreditCard && creditCardFee > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Processing fee (3%)</span>
                  <span className="tabular-nums text-amber-700 dark:text-amber-400">
                    {fmt(creditCardFee)}
                  </span>
                </div>
              )}
              <div className="border-t border-border pt-1.5 flex justify-between text-sm font-semibold">
                <span>Balance after payment</span>
                <span
                  className={`tabular-nums ${
                    balanceAfter <= 0 ? "text-green-600 dark:text-green-400" : ""
                  }`}
                >
                  {fmt(balanceAfter)}
                </span>
              </div>
              {balanceAfter <= 0 && (
                <p className="text-xs text-green-600 dark:text-green-400 font-medium">
                  ✓ Invoice will be fully paid
                </p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || parsedAmount <= 0 || !paymentMethod || !paymentDate}
            >
              {submitting ? "Recording…" : "Record Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
