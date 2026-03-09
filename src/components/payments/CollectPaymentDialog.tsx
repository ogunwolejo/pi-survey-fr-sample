"use client";

import { useState, useCallback } from "react";
import {
  CreditCard,
  FileText,
  Loader2,
  Copy,
  Check,
  ArrowLeft,
  MapPin,
  User,
  Briefcase,
  FileQuestion,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { useOrderSearch } from "@/src/hooks/useOrderSearch";
import {
  collectQuickbooksPayment,
  collectCheckPayment,
} from "@/src/hooks/usePayments";
import { OrderSearchInput } from "./OrderSearchInput";
import type {
  OrderSearchResult,
  CollectQBResponse,
  CollectCheckResponse,
} from "@/src/types/payment";

type Step = "search" | "review" | "method" | "quickbooks" | "check" | "result";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function todayISO(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

interface CollectPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CollectPaymentDialog({
  open,
  onOpenChange,
  onSuccess,
}: CollectPaymentDialogProps) {
  const orderSearch = useOrderSearch();

  const [step, setStep] = useState<Step>("search");
  const [selectedOrder, setSelectedOrder] = useState<OrderSearchResult | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Payment form state
  const [amount, setAmount] = useState("");
  const [paymentType, setPaymentType] = useState<string>("deposit");
  const [baseAmount, setBaseAmount] = useState("");
  const [taxAmount, setTaxAmount] = useState("");
  const [processingFee, setProcessingFee] = useState("");
  const [convenienceFee, setConvenienceFee] = useState("");
  const [notes, setNotes] = useState("");

  // Check-specific state
  const [checkNumber, setCheckNumber] = useState("");
  const [checkDate, setCheckDate] = useState(todayISO());
  const [bankName, setBankName] = useState("");
  const [memo, setMemo] = useState("");

  // Operation state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qbResult, setQbResult] = useState<CollectQBResponse | null>(null);
  const [checkResult, setCheckResult] = useState<CollectCheckResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const resetAll = useCallback(() => {
    setStep("search");
    setSelectedOrder(null);
    setSelectedJobId(null);
    setAmount("");
    setPaymentType("deposit");
    setBaseAmount("");
    setTaxAmount("");
    setProcessingFee("");
    setConvenienceFee("");
    setNotes("");
    setCheckNumber("");
    setCheckDate(todayISO());
    setBankName("");
    setMemo("");
    setLoading(false);
    setError(null);
    setQbResult(null);
    setCheckResult(null);
    setCopied(false);
    orderSearch.clear();
  }, [orderSearch]);

  const handleClose = () => {
    resetAll();
    onOpenChange(false);
  };

  const handleOrderSelect = (order: OrderSearchResult) => {
    setSelectedOrder(order);
    setAmount(order.balanceRemaining > 0 ? order.balanceRemaining.toString() : "");
    if (order.jobs.length === 1 && order.jobs[0]) {
      setSelectedJobId(order.jobs[0].id);
    }
    setStep("review");
  };

  const buildBreakdown = () => {
    const breakdown: Record<string, unknown> = {};
    if (paymentType) breakdown.paymentType = paymentType;
    if (baseAmount) breakdown.baseAmount = parseFloat(baseAmount);
    if (taxAmount) breakdown.taxAmount = parseFloat(taxAmount);
    if (processingFee) breakdown.processingFee = parseFloat(processingFee);
    if (convenienceFee) breakdown.convenienceFee = parseFloat(convenienceFee);
    if (notes.trim()) breakdown.notes = notes.trim();
    return breakdown;
  };

  const handleQBCollect = async () => {
    if (!selectedOrder) return;
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be a positive number");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await collectQuickbooksPayment(
        selectedOrder.id,
        parsedAmount,
        selectedJobId,
        buildBreakdown(),
      );
      setQbResult(result);
      setStep("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invoice");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckSubmit = async () => {
    if (!selectedOrder) return;
    const parsedAmount = parseFloat(amount);
    if (!checkNumber.trim()) {
      setError("Check number is required");
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be a positive number");
      return;
    }
    if (!checkDate) {
      setError("Check date is required");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await collectCheckPayment(
        selectedOrder.id,
        {
          amount: parsedAmount,
          checkNumber: checkNumber.trim(),
          checkDate,
          bankName: bankName.trim() || undefined,
          memo: memo.trim() || undefined,
          ...buildBreakdown(),
        },
        selectedJobId,
      );
      setCheckResult(result);
      setStep("result");
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record payment");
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === "search" && "Collect Payment"}
            {step === "review" && "Order Details"}
            {step === "method" && "Select Payment Method"}
            {step === "quickbooks" && "QuickBooks Payment"}
            {step === "check" && "Record Check Payment"}
            {step === "result" && "Payment Result"}
          </DialogTitle>
        </DialogHeader>

        {error && (
          <div className="bg-destructive/10 text-destructive text-sm rounded-md p-3">
            {error}
          </div>
        )}

        {/* Step 1: Order Search */}
        {step === "search" && (
          <div className="space-y-4 min-h-[340px]">
            <p className="text-sm text-muted-foreground">
              Search for an order by number, client name, or address to begin collecting payment.
            </p>
            <OrderSearchInput
              query={orderSearch.query}
              onQueryChange={orderSearch.setQuery}
              results={orderSearch.results}
              loading={orderSearch.loading}
              error={orderSearch.error}
              onSelect={handleOrderSelect}
            />
          </div>
        )}

        {/* Step 2: Order Review / Auto-fill */}
        {step === "review" && selectedOrder && (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-sm">
                  {selectedOrder.orderNumber}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-muted font-medium">
                  {selectedOrder.status.replace(/_/g, " ")}
                </span>
              </div>

              {selectedOrder.client && (
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span>
                    {selectedOrder.client.firstName} {selectedOrder.client.lastName}
                  </span>
                </div>
              )}

              {selectedOrder.propertyAddressLine1 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>
                    {[selectedOrder.propertyAddressLine1, selectedOrder.propertyCity, selectedOrder.propertyState]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 pt-2 border-t">
                <div>
                  <div className="text-xs text-muted-foreground">Price</div>
                  <div className="font-semibold text-sm">
                    {selectedOrder.price != null ? formatCurrency(selectedOrder.price) : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Paid</div>
                  <div className="font-semibold text-sm text-emerald-600">
                    {formatCurrency(selectedOrder.amountPaid)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Balance</div>
                  <div className="font-semibold text-sm text-amber-600">
                    {formatCurrency(selectedOrder.balanceRemaining)}
                  </div>
                </div>
              </div>

              {/* Linked entities */}
              <div className="flex flex-wrap gap-2 pt-2 border-t">
                {selectedOrder.quote && (
                  <span className="inline-flex items-center gap-1 text-xs bg-background border rounded-md px-2 py-1">
                    <FileQuestion className="h-3 w-3" />
                    {selectedOrder.quote.quoteNumber}
                  </span>
                )}
                {selectedOrder.jobs.map((j) => (
                  <span
                    key={j.id}
                    className="inline-flex items-center gap-1 text-xs bg-background border rounded-md px-2 py-1"
                  >
                    <Briefcase className="h-3 w-3" />
                    {j.jobNumber}
                  </span>
                ))}
              </div>
            </div>

            {selectedOrder.fullyPaid && (
              <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-sm rounded-md p-3">
                This order is already fully paid.
              </div>
            )}

            {!selectedOrder.canCollectPayment && !selectedOrder.fullyPaid && (
              <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-sm rounded-md p-3">
                This order is not yet eligible for payment collection.
              </div>
            )}

            {/* Job selector when multiple jobs exist */}
            {selectedOrder.jobs.length > 1 && (
              <div className="space-y-2">
                <Label>Associate with Job (optional)</Label>
                <Select
                  value={selectedJobId ?? "none"}
                  onValueChange={(v) => setSelectedJobId(v === "none" ? null : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a job" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific job</SelectItem>
                    {selectedOrder.jobs.map((j) => (
                      <SelectItem key={j.id} value={j.id}>
                        {j.jobNumber} ({j.status.replace(/_/g, " ")})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedOrder(null);
                  setStep("search");
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <Button
                className="flex-1"
                onClick={() => setStep("method")}
                disabled={!selectedOrder.canCollectPayment}
              >
                Continue to Payment
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Payment Method Selection */}
        {step === "method" && selectedOrder && (
          <div className="space-y-4">
            {/* Amount & Breakdown */}
            <div className="space-y-2">
              <Label htmlFor="collectAmount">
                Amount *{" "}
                <span className="text-xs text-muted-foreground font-normal">
                  (Balance: {formatCurrency(selectedOrder.balanceRemaining)})
                </span>
              </Label>
              <Input
                id="collectAmount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              {parseFloat(amount) > selectedOrder.balanceRemaining && selectedOrder.balanceRemaining > 0 && (
                <p className="text-xs text-amber-600">
                  Amount exceeds remaining balance of {formatCurrency(selectedOrder.balanceRemaining)}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Payment Type</Label>
              <Select value={paymentType} onValueChange={setPaymentType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deposit">Deposit</SelectItem>
                  <SelectItem value="full">Full Payment</SelectItem>
                  <SelectItem value="final">Final Payment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Optional breakdown fields */}
            <details className="group">
              <summary className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                Optional breakdown fields
              </summary>
              <div className="mt-3 space-y-3 pl-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="baseAmt" className="text-xs">Base Amount</Label>
                    <Input
                      id="baseAmt"
                      type="number"
                      step="0.01"
                      min="0"
                      value={baseAmount}
                      onChange={(e) => setBaseAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="taxAmt" className="text-xs">Tax Amount</Label>
                    <Input
                      id="taxAmt"
                      type="number"
                      step="0.01"
                      min="0"
                      value={taxAmount}
                      onChange={(e) => setTaxAmount(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="procFee" className="text-xs">Processing Fee</Label>
                    <Input
                      id="procFee"
                      type="number"
                      step="0.01"
                      min="0"
                      value={processingFee}
                      onChange={(e) => setProcessingFee(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="convFee" className="text-xs">Convenience Fee</Label>
                    <Input
                      id="convFee"
                      type="number"
                      step="0.01"
                      min="0"
                      value={convenienceFee}
                      onChange={(e) => setConvenienceFee(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="payNotes" className="text-xs">Notes</Label>
                  <Textarea
                    id="payNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Optional notes..."
                  />
                </div>
              </div>
            </details>

            {/* Method selection */}
            <div className="grid grid-cols-1 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("quickbooks");
                }}
                className="flex items-center gap-3 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors text-left"
              >
                <CreditCard className="h-5 w-5 text-blue-600 shrink-0" />
                <div>
                  <p className="font-medium text-sm">QuickBooks Payment</p>
                  <p className="text-xs text-muted-foreground">
                    Create invoice &amp; generate payment link
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("check");
                }}
                className="flex items-center gap-3 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors text-left"
              >
                <FileText className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <p className="font-medium text-sm">Record Check Payment</p>
                  <p className="text-xs text-muted-foreground">
                    Manually record a check or cash payment
                  </p>
                </div>
              </button>
            </div>

            <Button
              variant="outline"
              onClick={() => setStep("review")}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Order Details
            </Button>
          </div>
        )}

        {/* Step 4a: QuickBooks confirmation */}
        {step === "quickbooks" && selectedOrder && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              This will create a QuickBooks invoice for{" "}
              <span className="font-semibold">{formatCurrency(parseFloat(amount) || 0)}</span>{" "}
              for order <span className="font-mono">{selectedOrder.orderNumber}</span> and generate a
              payment link.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setStep("method")}
                disabled={loading}
              >
                Back
              </Button>
              <Button onClick={handleQBCollect} disabled={loading} className="flex-1">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Invoice
              </Button>
            </div>
          </div>
        )}

        {/* Step 4b: Check form */}
        {step === "check" && selectedOrder && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="dialogCheckNum">Check Number *</Label>
              <Input
                id="dialogCheckNum"
                value={checkNumber}
                onChange={(e) => setCheckNumber(e.target.value)}
                placeholder="e.g. 1234"
                maxLength={50}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dialogCheckDate">Check Date *</Label>
              <Input
                id="dialogCheckDate"
                type="date"
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dialogBankName">Bank Name</Label>
              <Input
                id="dialogBankName"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. Chase Bank"
                maxLength={100}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="dialogMemo">Memo</Label>
              <Textarea
                id="dialogMemo"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="Optional memo..."
                rows={2}
                maxLength={500}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setStep("method")}
                disabled={loading}
              >
                Back
              </Button>
              <Button
                onClick={handleCheckSubmit}
                disabled={loading}
                className="flex-1"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Record Check Payment
              </Button>
            </div>
          </div>
        )}

        {/* Step 5: Result */}
        {step === "result" && (
          <div className="space-y-4">
            {qbResult && (
              <>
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
                      <Button variant="outline" size="icon" onClick={handleCopyUrl}>
                        {copied ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {checkResult && (
              <div className="bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <p className="text-sm font-medium text-green-800 dark:text-green-200">
                  Check payment recorded
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {checkResult.paymentNumber} — {formatCurrency(checkResult.amount)}
                </p>
                {checkResult.fullyPaid && (
                  <p className="text-xs text-emerald-600 mt-1 font-medium">
                    Order is now fully paid
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
              <Button
                onClick={() => {
                  resetAll();
                  setStep("search");
                }}
                variant="secondary"
              >
                Collect Another
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
