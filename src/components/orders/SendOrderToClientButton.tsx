"use client";

import { useState } from "react";
import { Loader2, Send, RefreshCw } from "lucide-react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { OrderStatus } from "@/src/enums/order-status";

interface SendOrderToClientButtonProps {
  order: {
    id: string;
    orderNumber: string;
    status: string;
    price: number | string;
    quoteId?: string | null;
  };
  userRole: string;
  onSuccess: () => void;
}

type PaymentTermsValue = "pre_pay" | "fifty_fifty" | "full_with_discount" | "post_closing";

const PAYMENT_TERMS_LABELS: Record<PaymentTermsValue, string> = {
  pre_pay: "Pre-pay (full payment upfront)",
  fifty_fifty: "50/50 (half upfront, half on delivery)",
  full_with_discount: "Full with Discount",
  post_closing: "After Completion of Work",
};

const ALLOWED_ROLES = new Set(["super_admin", "admin", "office_manager", "pls_reviewer"]);

function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

export function SendOrderToClientButton({
  order,
  userRole,
  onSuccess,
}: SendOrderToClientButtonProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const [paymentRequired, setPaymentRequired] = useState(true);
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermsValue>("pre_pay");
  const [depositPercentage, setDepositPercentage] = useState<50 | 100>(100);

  if (!ALLOWED_ROLES.has(userRole)) return null;

  const isSend = order.status === OrderStatus.PENDING_REVIEW;
  const isResend = order.status === OrderStatus.PENDING_CONTRACT;
  if (!isSend && !isResend) return null;

  const price = typeof order.price === "string" ? parseFloat(order.price) : order.price;
  const hasPrice = price > 0;

  const computedDeposit = hasPrice ? (price * depositPercentage) / 100 : 0;

  async function handleSend() {
    setSending(true);
    try {
      const endpoint = isResend
        ? `/api/orders/${order.id}/resend-to-client`
        : `/api/orders/${order.id}/send-to-client`;

      await api.post(endpoint, {
        paymentRequired,
        paymentTerms: paymentRequired ? paymentTerms : undefined,
        depositPercentage: paymentRequired ? depositPercentage : undefined,
      });

      toast.success(
        isResend ? "Order resent to client" : "Order sent to client",
        { description: `${order.orderNumber} has been ${isResend ? "resent" : "sent"} successfully.` },
      );
      setDialogOpen(false);
      onSuccess();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : `Failed to ${isResend ? "resend" : "send"} order`,
      );
    } finally {
      setSending(false);
    }
  }

  function resetOverrides() {
    setPaymentRequired(true);
    setPaymentTerms("pre_pay");
    setDepositPercentage(100);
  }

  const label = isResend ? "Resend to Client" : "Send to Client";
  const Icon = isResend ? RefreshCw : Send;

  if (!hasPrice) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <Button size="sm" variant="outline" disabled className="text-xs">
                <Icon className="h-3.5 w-3.5 mr-1" />
                {label}
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Set a price before sending to client</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="text-xs"
        onClick={() => {
          if (order.quoteId) {
            toast.error("Contract has already been signed through the linked quote. Order proposals cannot be sent for quote-originated orders.");
            return;
          }
          resetOverrides();
          setDialogOpen(true);
        }}
      >
        <Icon className="h-3.5 w-3.5 mr-1" />
        {label}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>
              Review payment settings for{" "}
              <span className="font-medium text-foreground">{order.orderNumber}</span>{" "}
              before {isResend ? "resending" : "sending"}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Separator />

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="order-payment-required" className="text-sm font-medium">
                Payment Required
              </Label>
              <Switch
                id="order-payment-required"
                checked={paymentRequired}
                onCheckedChange={setPaymentRequired}
              />
            </div>

            {paymentRequired && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="order-payment-terms" className="text-sm">
                    Payment Terms
                  </Label>
                  <Select
                    value={paymentTerms}
                    onValueChange={(v) => setPaymentTerms(v as PaymentTermsValue)}
                  >
                    <SelectTrigger id="order-payment-terms" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        Object.entries(PAYMENT_TERMS_LABELS) as [PaymentTermsValue, string][]
                      ).map(([value, lbl]) => (
                        <SelectItem key={value} value={value}>
                          {lbl}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="order-deposit-pct" className="text-sm">
                    Deposit Percentage
                  </Label>
                  <Select
                    value={String(depositPercentage)}
                    onValueChange={(v) => setDepositPercentage(Number(v) as 50 | 100)}
                  >
                    <SelectTrigger id="order-deposit-pct" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="100">100% upfront</SelectItem>
                      <SelectItem value="50">50% deposit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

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
                      {formatCurrency(price)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={sending}
            >
              Cancel
            </Button>
            <Button onClick={handleSend} disabled={sending}>
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isResend ? "Resending…" : "Sending…"}
                </>
              ) : (
                <>
                  <Icon className="h-4 w-4" />
                  {label}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
