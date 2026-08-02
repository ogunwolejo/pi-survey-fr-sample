"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { io } from "socket.io-client";
import {
  CheckCircle,
  AlertCircle,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  MapPin,
  FileText,
  DollarSign,
  RefreshCw,
} from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Card, CardContent } from "@/src/components/ui/card";
import { PaymentMethodSelector } from "@/src/components/proposal/PaymentMethodSelector";

// ── Types ────────────────────────────────────────────────────────────────────

interface OrderSummary {
  id: string;
  orderNumber: string;
  propertyAddress: string;
  surveyType: string | null;
  price: number;
}

interface InvoiceInfo {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
}

type PaymentStatusResponse =
  | { status: "unsigned"; redirectUrl: string }
  | { status: "awaiting_method"; order: OrderSummary; payment: PaymentInfo }
  | { status: "awaiting_payment"; payNowUrl: string; order: OrderSummary; invoice: InvoiceInfo }
  | { status: "paid"; order: OrderSummary };

interface PaymentInfo {
  required: boolean;
  terms: string;
  depositPercentage: number;
  depositAmount: number;
  processingFee: { cardRate: number; achRate: number };
}

interface InvoiceResponse {
  stripeCheckoutSessionId: string;
  payNowUrl: string;
  invoice: {
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    baseAmount: number;
    processingFee: number;
    taxAmount: number;
  };
}

type PageState =
  | { kind: "loading" }
  | { kind: "unsigned" }
  | { kind: "awaiting_method"; order: OrderSummary; payment: PaymentInfo }
  | { kind: "awaiting_payment"; payNowUrl: string; order: OrderSummary; invoiceId: string }
  | { kind: "paid"; order: OrderSummary }
  | { kind: "error"; type: "expired" | "invalid" | "network" | "generic"; message?: string };

// ── Helpers ──────────────────────────────────────────────────────────────────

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
    default:
      return terms.replace(/_/g, " ");
  }
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function OrderPaymentPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token ?? "";

  const [state, setState] = useState<PageState>({ kind: "loading" });
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.get<PaymentStatusResponse>(
        `/api/order-proposals/${token}/payment-status`,
        { authRequired: false },
      );
      const d = res.data;

      switch (d.status) {
        case "unsigned":
          setState({ kind: "unsigned" });
          router.replace(`/order-proposal/${token}`);
          return;
        case "awaiting_method":
          setState({ kind: "awaiting_method", order: d.order, payment: d.payment });
          return;
        case "awaiting_payment":
          setState({ kind: "awaiting_payment", payNowUrl: d.payNowUrl, order: d.order, invoiceId: d.invoice.id });
          return;
        case "paid":
          stopPolling();
          setState({ kind: "paid", order: d.order });
          return;
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 410) {
          setState({ kind: "error", type: "expired" });
        } else if (err.status === 404) {
          setState({ kind: "error", type: "invalid" });
        } else {
          setState({ kind: "error", type: "generic", message: err.message });
        }
      } else {
        setState({ kind: "error", type: "network" });
      }
    }
  }, [token, router, stopPolling]);

  useEffect(() => {
    if (!token) return;
    void fetchStatus();
  }, [token, fetchStatus]);

  const awaitingInvoiceId = state.kind === "awaiting_payment" ? state.invoiceId : null;

  useEffect(() => {
    if (!awaitingInvoiceId) return;
    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";
    const sock = io(SOCKET_URL, { path: "/socket.io" });
    const handler = (payload: { invoiceId?: string }) => {
      if (payload.invoiceId === awaitingInvoiceId) {
        stopPolling();
        void fetchStatus();
      }
    };
    sock.on("invoice:payment_received", handler);
    return () => {
      sock.off("invoice:payment_received", handler);
      sock.disconnect();
    };
  }, [awaitingInvoiceId, stopPolling, fetchStatus]);

  useEffect(() => {
    if (state.kind !== "awaiting_payment") return;
    stopPolling();
    // Checkout opens in a separate tab. Refresh immediately when the client
    // returns, with a short fallback poll in case the webhook is delayed.
    const refreshOnReturn = () => {
      if (document.visibilityState === "visible") void fetchStatus();
    };
    window.addEventListener("focus", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshOnReturn);
    const POLL_INTERVAL_MS = 5_000;
    pollRef.current = setInterval(() => void fetchStatus(), POLL_INTERVAL_MS);
    return () => {
      window.removeEventListener("focus", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshOnReturn);
      stopPolling();
    };
  }, [state.kind, stopPolling, fetchStatus]);

  async function handleCreateInvoice(
    method: "credit_card" | "ach",
    payFullWithDiscount = false,
  ) {
    setInvoiceLoading(true);
    try {
      const res = await api.post<InvoiceResponse>(
        `/api/order-proposals/${token}/create-invoice`,
        { paymentMethod: method, payFullWithDiscount },
        { authRequired: false },
      );
      setState((prev) => ({
        kind: "awaiting_payment",
        payNowUrl: res.data.payNowUrl,
        order: prev.kind === "awaiting_method" ? prev.order : { id: "", orderNumber: "", propertyAddress: "", surveyType: null, price: 0 },
        invoiceId: res.data.invoice.id,
      }));
    } catch (err) {
      console.error("[OrderPayment] Invoice creation failed", err);
    } finally {
      setInvoiceLoading(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (state.kind === "loading") {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (state.kind === "unsigned") {
    return null;
  }

  if (state.kind === "error") {
    return <ErrorView type={state.type} message={state.message} onRetry={fetchStatus} />;
  }

  if (state.kind === "paid") {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mx-auto mb-5">
          <CheckCircle className="size-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Payment Already Received
        </h1>
        <p className="text-zinc-500 mb-8 leading-relaxed">
          Thank you! Your payment has been confirmed and our research team has
          been notified. We&apos;ll be in touch shortly.
        </p>
        {state.order.orderNumber && (
          <div className="inline-block bg-orange-50 border border-orange-200 rounded-xl px-8 py-5">
            <p className="text-xs font-medium text-orange-700 uppercase tracking-wider mb-1">
              Order Number
            </p>
            <p className="text-3xl font-mono font-bold text-[#FF8401]">
              {state.order.orderNumber}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (state.kind === "awaiting_payment") {
    return (
      <div className="max-w-md mx-auto py-8 space-y-6">
        <OrderSummaryCard order={state.order} />
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-orange-100 mx-auto">
            <CreditCard className="size-8 text-[#FF8401]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 mb-2">
              Complete Your Payment
            </h1>
            <p className="text-zinc-500 leading-relaxed">
              Click the button below to complete your payment securely through
              Stripe.
            </p>
          </div>
          <Button
            asChild
            className="bg-[#FF8401] hover:bg-[#E67601] text-white h-12 px-8 text-base"
          >
            <a href={state.payNowUrl} target="_blank" rel="noopener noreferrer">
              Pay securely with Stripe
              <ExternalLink className="size-4 ml-2" />
            </a>
          </Button>
          <div className="pt-4 border-t border-zinc-100">
            <div className="flex items-center justify-center gap-2">
              <Loader2 className="size-4 text-[#FF8401] animate-spin" />
              <p className="text-sm text-zinc-500">
                Waiting for payment confirmation…
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // awaiting_method
  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Complete Your Payment
        </h1>
        <p className="text-zinc-500">
          Your proposal has been signed. Please select a payment method to proceed.
        </p>
      </div>
      <OrderSummaryCard order={state.order} payment={state.payment} />
      <PaymentMethodSelector
        baseAmount={state.order.price}
        taxAmount={0}
        depositPercentage={state.payment.depositPercentage}
        paymentTerms={state.payment.terms}
        onProceed={handleCreateInvoice}
        isLoading={invoiceLoading}
      />
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

function OrderSummaryCard({ order, payment }: { order: OrderSummary; payment?: PaymentInfo }) {
  return (
    <Card>
      <CardContent className="py-5 space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">
          Order Summary
        </h3>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
              <FileText className="size-4 text-[#FF8401]" />
            </div>
            <div>
              <p className="text-xs text-zinc-400">Order Number</p>
              <p className="text-sm font-mono font-semibold text-[#FF8401]">
                {order.orderNumber}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
              <MapPin className="size-4 text-[#FF8401]" />
            </div>
            <div>
              <p className="text-xs text-zinc-400">Property Address</p>
              <p className="text-sm text-zinc-900">{order.propertyAddress}</p>
            </div>
          </div>
          {order.surveyType && (
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
                <FileText className="size-4 text-[#FF8401]" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Survey Type</p>
                <p className="text-sm text-zinc-900 capitalize">
                  {order.surveyType.replace(/_/g, " ")}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
              <DollarSign className="size-4 text-[#FF8401]" />
            </div>
            <div>
              <p className="text-xs text-zinc-400">Total Price</p>
              <p className="text-sm font-semibold text-zinc-900">
                {formatCurrency(order.price)}
              </p>
            </div>
          </div>
          {payment && payment.depositAmount > 0 && (
            <div className="bg-orange-50/60 border border-orange-100 rounded-lg px-4 py-3">
              <p className="text-sm text-zinc-700">
                <span className="font-semibold">Deposit Due:</span>{" "}
                {formatCurrency(payment.depositAmount)} ({payment.depositPercentage}%)
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                {formatPaymentTerms(payment.terms, payment.required)}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ErrorView({ type, message, onRetry }: { type: string; message?: string; onRetry: () => void }) {
  if (type === "expired") {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 mx-auto mb-5">
          <Clock className="size-8 text-amber-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Link Expired</h1>
        <p className="text-zinc-500 mb-6 leading-relaxed">
          This payment link is no longer valid. Please contact Pi Surveying for assistance.
        </p>
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-2 text-sm">
          <p className="text-zinc-600">
            Phone:{" "}
            <a href="tel:(312) 555-0100" className="text-[#FF8401] font-medium hover:underline">
              (312) 555-0100
            </a>
          </p>
          <p className="text-zinc-600">
            Email:{" "}
            <a href="mailto:info@pisurveying.com" className="text-[#FF8401] font-medium hover:underline">
              info@pisurveying.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  if (type === "invalid") {
    return (
      <div className="text-center py-16">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mx-auto mb-5">
          <AlertCircle className="size-8 text-zinc-400" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Invalid Link</h1>
        <p className="text-zinc-500 max-w-sm mx-auto">
          This payment link is not valid. Please check the link or contact Pi Surveying for assistance.
        </p>
      </div>
    );
  }

  if (type === "network") {
    return (
      <div className="text-center py-16 max-w-md mx-auto space-y-4">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mx-auto mb-5">
          <AlertCircle className="size-8 text-zinc-400" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Connection Error</h1>
        <p className="text-zinc-500">
          We couldn&apos;t connect to the server. Please check your internet connection and try again.
        </p>
        <Button
          onClick={onRetry}
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className="size-4" />
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="text-center py-16 max-w-md mx-auto space-y-4">
      <AlertCircle className="size-12 text-zinc-300 mx-auto mb-4" />
      <h1 className="text-xl font-bold text-zinc-900 mb-2">Something Went Wrong</h1>
      <p className="text-zinc-500">{message ?? "An unexpected error occurred. Please try again or contact support."}</p>
      <Button
        onClick={onRetry}
        variant="outline"
        className="gap-2"
      >
        <RefreshCw className="size-4" />
        Try Again
      </Button>
    </div>
  );
}
