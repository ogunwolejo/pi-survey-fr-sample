"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Send, ShieldCheck, AlertTriangle, UserCircle2, ScanSearch } from "lucide-react";
import { toast } from "sonner";

import { api, ApiClientError } from "@/src/lib/api-client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Label } from "@/src/components/ui/label";
import { Switch } from "@/src/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Separator } from "@/src/components/ui/separator";

interface SendToClientDialogProps {
  quoteId: string;
  quoteName: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  isResend?: boolean;
}

type DetectionSource = "quote_customer_type" | "survey_type" | "client_customer_type" | "none";

interface PaymentDetection {
  paymentRequired: boolean;
  reason: string;
  paymentTerms: string;
  depositPercentage: number;
  depositAmount: number;
  totalPrice: number;
  needsSelection: boolean;
  detectionSource: DetectionSource;
}

type PaymentTermsValue = "pre_pay" | "fifty_fifty" | "full_with_discount" | "post_closing";

const PAYMENT_TERMS_LABELS: Record<PaymentTermsValue, string> = {
  pre_pay: "Pre-pay (full payment upfront)",
  fifty_fifty: "50/50 (half upfront, half on delivery)",
  full_with_discount: "Full with Discount",
  post_closing: "After Completion of Work",
};

type QuoteCustomerType =
  | "individual_homeowner"
  | "attorney_law_office"
  | "realtor"
  | "title_company"
  | "engineering_construction"
  | "architecture_firm"
  | "government_municipality"
  | "other";

const QUOTE_CUSTOMER_TYPE_LABELS: Record<QuoteCustomerType, string> = {
  individual_homeowner: "Individual / Homeowner",
  attorney_law_office: "Attorney / Law Office",
  realtor: "Realtor",
  title_company: "Title Company",
  engineering_construction: "Engineering / Construction",
  architecture_firm: "Architecture Firm",
  government_municipality: "Government / Municipality",
  other: "Other",
};

const DETECTION_SOURCE_LABELS: Record<Exclude<DetectionSource, "none">, string> = {
  quote_customer_type: "Auto-detected from customer type",
  survey_type: "Auto-detected from survey type",
  client_customer_type: "Auto-detected from client profile",
};

function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function SendToClientDialog({
  quoteId,
  quoteName,
  isOpen,
  onOpenChange,
  onSuccess,
  isResend = false,
}: SendToClientDialogProps) {
  const [detection, setDetection] = useState<PaymentDetection | null>(null);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [paymentRequired, setPaymentRequired] = useState(true);
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermsValue>("pre_pay");
  const [depositPercentage, setDepositPercentage] = useState<50 | 100>(100);

  const [selectedCustomerType, setSelectedCustomerType] = useState<QuoteCustomerType | "">("");

  const [sending, setSending] = useState(false);

  const fetchDetection = useCallback(
    async (customerTypeOverride?: QuoteCustomerType) => {
      setFetchLoading(true);
      setFetchError(null);
      try {
        const url = customerTypeOverride
          ? `/api/quotes/${quoteId}/payment-detection?customerTypeOverride=${customerTypeOverride}`
          : `/api/quotes/${quoteId}/payment-detection`;
        const res = await api.get<PaymentDetection>(url);
        const d = res.data;
        setDetection(d);
        setPaymentRequired(d.paymentRequired);
        setPaymentTerms(d.paymentTerms as PaymentTermsValue);
        setDepositPercentage(d.depositPercentage === 50 ? 50 : 100);
      } catch (err) {
        setFetchError(
          err instanceof ApiClientError ? err.message : "Failed to load payment detection",
        );
      } finally {
        setFetchLoading(false);
      }
    },
    [quoteId],
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedCustomerType("");
      void fetchDetection();
    }
  }, [isOpen, fetchDetection]);

  const handleCustomerTypeSelect = (value: string) => {
    const type = value as QuoteCustomerType;
    setSelectedCustomerType(type);
    void fetchDetection(type);
  };

  const computedDeposit =
    detection != null ? (detection.totalPrice * depositPercentage) / 100 : 0;

  const handleSend = async () => {
    setSending(true);
    try {
      const endpoint = isResend
        ? `/api/quotes/${quoteId}/resend-to-client`
        : `/api/quotes/${quoteId}/send-to-client`;
      await api.post(endpoint, {
        paymentRequired,
        paymentTerms: paymentRequired ? paymentTerms : undefined,
        depositPercentage: paymentRequired ? depositPercentage : undefined,
      });
      toast.success(isResend ? "Quote resent to client" : "Quote sent to client", {
        description: `${quoteName} has been ${isResend ? "resent" : "sent"} successfully.`,
      });
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : `Failed to ${isResend ? "resend" : "send"} quote`,
      );
    } finally {
      setSending(false);
    }
  };

  const needsSelection = detection?.needsSelection === true && selectedCustomerType === "";
  const canSend = !sending && !fetchLoading && fetchError === null && !needsSelection;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isResend ? "Resend Quote to Client" : "Send Quote to Client"}</DialogTitle>
          <DialogDescription>
            Review payment settings for{" "}
            <span className="font-medium text-foreground">{quoteName}</span> before {isResend ? "resending" : "sending"}.
          </DialogDescription>
        </DialogHeader>

        {fetchLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {fetchError && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {fetchError}
          </div>
        )}

        {!fetchLoading && !fetchError && detection && (
          <div className="space-y-4">
            {detection.needsSelection && selectedCustomerType === "" ? (
              /* ── Customer type selector (shown when neither quote customerType nor surveyType is set) ── */
              <div className="space-y-3">
                <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20 px-4 py-3">
                  <div className="flex items-start gap-2">
                    <UserCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                        Customer type not set
                      </p>
                      <p className="text-sm text-amber-700 dark:text-amber-400 mt-0.5">
                        Select a customer type to auto-detect payment settings.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="customer-type-select" className="text-sm font-medium">
                    Customer Type
                  </Label>
                  <Select value={selectedCustomerType} onValueChange={handleCustomerTypeSelect}>
                    <SelectTrigger id="customer-type-select" className="w-full">
                      <SelectValue placeholder="Select customer type…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        Object.entries(QUOTE_CUSTOMER_TYPE_LABELS) as [QuoteCustomerType, string][]
                      ).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              /* ── Auto-detected banner ── */
              <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
                <div className="flex items-start gap-2">
                  {detection.detectionSource === "survey_type" ? (
                    <ScanSearch className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {detection.detectionSource !== "none"
                        ? DETECTION_SOURCE_LABELS[detection.detectionSource]
                        : "Manual selection"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">{detection.reason}</p>
                  </div>
                </div>
              </div>
            )}

            {!needsSelection && (
              <>
                <Separator />

                {/* Payment required toggle */}
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="payment-required" className="text-sm font-medium">
                    Payment Required
                  </Label>
                  <Switch
                    id="payment-required"
                    checked={paymentRequired}
                    onCheckedChange={setPaymentRequired}
                  />
                </div>

                {paymentRequired && (
                  <div className="space-y-4">
                    {/* Payment terms */}
                    <div className="space-y-2">
                      <Label htmlFor="payment-terms" className="text-sm">
                        Payment Terms
                      </Label>
                      <Select
                        value={paymentTerms}
                        onValueChange={(v) => setPaymentTerms(v as PaymentTermsValue)}
                      >
                        <SelectTrigger id="payment-terms" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(
                            Object.entries(PAYMENT_TERMS_LABELS) as [PaymentTermsValue, string][]
                          ).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Deposit percentage */}
                    <div className="space-y-2">
                      <Label htmlFor="deposit-pct" className="text-sm">
                        Deposit Percentage
                      </Label>
                      <Select
                        value={String(depositPercentage)}
                        onValueChange={(v) => setDepositPercentage(Number(v) as 50 | 100)}
                      >
                        <SelectTrigger id="deposit-pct" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="100">100% upfront</SelectItem>
                          <SelectItem value="50">50% deposit</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Deposit summary */}
                    <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Deposit amount</span>
                        <span className="font-semibold text-foreground">
                          {formatCurrency(computedDeposit)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm mt-1">
                        <span className="text-muted-foreground">Total price</span>
                        <span className="text-muted-foreground">
                          {formatCurrency(detection.totalPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            Cancel
          </Button>
          <Button onClick={handleSend} disabled={!canSend}>
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isResend ? "Resending…" : "Sending…"}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {isResend ? "Resend to Client" : "Send to Client"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
