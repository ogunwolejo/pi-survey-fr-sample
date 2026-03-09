"use client";

import { useState } from "react";
import { CreditCard, FileText, Loader2, Copy, Mail, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import {
  collectQuickbooksPayment,
  collectCheckPayment,
} from "@/src/hooks/usePayments";
import type { CollectQBResponse, CollectCheckResponse } from "@/src/types/payment";
import { RecordCheckForm } from "./RecordCheckForm";

type Mode = "select" | "quickbooks" | "check";

interface CollectPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  jobId?: string | null;
  balanceRemaining: number;
  onSuccess: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

export function CollectPaymentModal({
  open,
  onOpenChange,
  orderId,
  jobId,
  balanceRemaining,
  onSuccess,
}: CollectPaymentModalProps) {
  const [mode, setMode] = useState<Mode>("select");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qbResult, setQbResult] = useState<CollectQBResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleClose = () => {
    setMode("select");
    setError(null);
    setQbResult(null);
    setCopied(false);
    onOpenChange(false);
  };

  const handleQBCollect = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await collectQuickbooksPayment(orderId, balanceRemaining, jobId);
      setQbResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invoice");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!qbResult?.paymentUrl) return;
    await navigator.clipboard.writeText(qbResult.paymentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCheckSuccess = () => {
    onSuccess();
    handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Collect Payment</DialogTitle>
        </DialogHeader>

        {error && (
          <div className="bg-destructive/10 text-destructive text-sm rounded-md p-3">
            {error}
          </div>
        )}

        {mode === "select" && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Balance due: <span className="font-semibold">{formatCurrency(balanceRemaining)}</span>
            </p>
            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => setMode("quickbooks")}
                className="flex items-center gap-3 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors text-left"
              >
                <CreditCard className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium">Send QuickBooks Invoice</p>
                  <p className="text-xs text-muted-foreground">
                    Create or reuse a QB invoice and generate a payment link
                  </p>
                </div>
              </button>
              <button
                onClick={() => setMode("check")}
                className="flex items-center gap-3 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors text-left"
              >
                <FileText className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="font-medium">Record Check Payment</p>
                  <p className="text-xs text-muted-foreground">
                    Manually record a check or cash payment
                  </p>
                </div>
              </button>
            </div>
          </div>
        )}

        {mode === "quickbooks" && !qbResult && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will create a QuickBooks invoice for{" "}
              <span className="font-semibold">{formatCurrency(balanceRemaining)}</span>{" "}
              and generate a payment link.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setMode("select")} disabled={loading}>
                Back
              </Button>
              <Button onClick={handleQBCollect} disabled={loading} className="flex-1">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Invoice
              </Button>
            </div>
          </div>
        )}

        {mode === "quickbooks" && qbResult && (
          <div className="space-y-4">
            <div className="bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <p className="text-sm font-medium text-green-800 dark:text-green-200">
                Invoice created successfully
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {qbResult.invoiceNumber} — {formatCurrency(qbResult.amount)}
              </p>
            </div>

            {qbResult.paymentUrl && (
              <div className="space-y-2">
                <Label>Payment URL</Label>
                <div className="flex gap-2">
                  <Input
                    value={qbResult.paymentUrl}
                    readOnly
                    className="font-mono text-xs"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyUrl}
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Done
              </Button>
            </div>
          </div>
        )}

        {mode === "check" && (
          <RecordCheckForm
            orderId={orderId}
            jobId={jobId}
            balanceRemaining={balanceRemaining}
            onSuccess={handleCheckSuccess}
            onBack={() => setMode("select")}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
