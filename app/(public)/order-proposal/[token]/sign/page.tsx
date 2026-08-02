"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { io } from "socket.io-client";
import {
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  CreditCard,
  ExternalLink,
  Loader2,
  PenLine,
} from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import {
  SignatureCapture,
  type SignatureData,
} from "@/src/components/proposal/SignatureCapture";
import { PaymentMethodSelector } from "@/src/components/proposal/PaymentMethodSelector";

// ── Types ────────────────────────────────────────────────────────────────────

interface SignerInfo {
  name: string;
  email: string;
}

interface OrderProposalData {
  order: {
    id: string;
    orderNumber: string;
    propertyAddress: string;
    surveyType: string | null;
    price: number;
    priceBreakdown: unknown;
    estimatedTimeframe: string | null;
    country: string | null;
  };
  client: { name: string; email: string };
  payment: {
    required: boolean;
    terms: string;
    depositPercentage: number;
    depositAmount: number;
    processingFee: { cardRate: number; achRate: number };
  };
  proposal: {
    companyName: string;
    companyPhone: string;
    companyEmail: string;
    companyAddress: string;
    termsAndConditions: string;
  };
  token: { expiresAt: string; alreadyAccepted: boolean };
}

type PostSignState =
  | { kind: "idle" }
  | { kind: "success"; orderNumber?: string }
  | { kind: "payment_required" }
  | { kind: "awaiting_payment"; payNowUrl: string; invoiceId: string }
  | { kind: "payment_confirmed"; orderNumber?: string };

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

// ── Main sign page ──────────────────────────────────────────────────────────

export default function OrderProposalSignPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token ?? "";

  const [signer, setSigner] = useState<SignerInfo | null>(null);
  const [data, setData] = useState<OrderProposalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [signature, setSignature] = useState<SignatureData | null>(null);
  const [sigError, setSigError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [postSign, setPostSign] = useState<PostSignState>({ kind: "idle" });
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const awaitingInvoiceId =
    postSign.kind === "awaiting_payment" ? postSign.invoiceId : null;

  useEffect(() => {
    if (!awaitingInvoiceId) return;
    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";
    const sock = io(SOCKET_URL, { path: "/socket.io" });
    const handler = (payload: { invoiceId?: string }) => {
      if (payload.invoiceId === awaitingInvoiceId) {
        stopPolling();
        setPostSign({ kind: "payment_confirmed" });
      }
    };
    sock.on("invoice:payment_received", handler);
    return () => {
      sock.off("invoice:payment_received", handler);
      sock.disconnect();
    };
  }, [awaitingInvoiceId, stopPolling]);

  useEffect(() => {
    const stored = sessionStorage.getItem(`order-proposal-signer-${token}`);
    if (!stored) {
      router.replace(`/order-proposal/${token}`);
      return;
    }
    try {
      const parsed = JSON.parse(stored) as SignerInfo;
      if (!parsed.name || !parsed.email) throw new Error("invalid");
      setSigner(parsed);
    } catch {
      router.replace(`/order-proposal/${token}`);
      return;
    }

    api
      .get<OrderProposalData>(`/api/order-proposals/${token}`, { authRequired: false })
      .then((res) => setData(res.data))
      .catch(() => router.replace(`/order-proposal/${token}`))
      .finally(() => setLoading(false));
  }, [token, router]);

  const checkPaymentStatus = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.get<OrderProposalData>(
        `/api/order-proposals/${token}`,
        { authRequired: false },
      );
      if (res.data.token.alreadyAccepted) {
        stopPolling();
        setPostSign({ kind: "payment_confirmed" });
      }
    } catch {
      // ignore
    }
  }, [token, stopPolling]);

  async function handleSubmitSignature() {
    if (!signature || !signature.text.trim()) {
      setSigError("Please provide your signature");
      return;
    }
    if (!signer) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api.post<{
        signed: boolean;
        paymentRequired?: boolean;
        order?: { id: string; orderNumber: string; status: string };
      }>(
        `/api/order-proposals/${token}/sign`,
        {
          signerName: signer.name,
          signerEmail: signer.email,
          signatureType: signature.type,
          signatureText: signature.text,
          signatureImageData: signature.imageData ?? undefined,
        },
        { authRequired: false },
      );

      sessionStorage.removeItem(`order-proposal-signer-${token}`);

      if (res.data.paymentRequired) {
        setPostSign({ kind: "payment_required" });
      } else {
        setPostSign({
          kind: "success",
          orderNumber: res.data.order?.orderNumber,
        });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSubmitError(err.message);
      } else {
        setSubmitError("Failed to sign. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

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
      setPostSign({
        kind: "awaiting_payment",
        payNowUrl: res.data.payNowUrl,
        invoiceId: res.data.invoice.id,
      });
      stopPolling();
      const POLL_INTERVAL_MS = 5_000;
      pollRef.current = setInterval(
        () => void checkPaymentStatus(),
        POLL_INTERVAL_MS,
      );
    } catch (err) {
      console.error("[OrderProposal] Invoice creation failed", err);
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Payment setup failed. Please try again.",
      );
    } finally {
      setInvoiceLoading(false);
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────

  if (loading || !signer) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    );
  }

  // ── Post-sign states ───────────────────────────────────────────────────────

  if (postSign.kind === "success") {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mx-auto mb-5">
          <CheckCircle className="size-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Order Accepted!
        </h1>
        <p className="text-zinc-500 mb-8 leading-relaxed">
          Thank you for choosing Pi Surveying. Our research team has been notified
          and will begin working on your survey.
        </p>
        {postSign.orderNumber && (
          <div className="inline-block bg-orange-50 border border-orange-200 rounded-xl px-8 py-5">
            <p className="text-xs font-medium text-orange-700 uppercase tracking-wider mb-1">
              Order Number
            </p>
            <p className="text-3xl font-mono font-bold text-[#FF8401]">
              {postSign.orderNumber}
            </p>
          </div>
        )}
        <p className="text-sm text-zinc-400 mt-6">
          A confirmation email will be sent shortly with next steps.
        </p>
      </div>
    );
  }

  if (postSign.kind === "payment_confirmed") {
    return (
      <div className="text-center py-16 max-w-md mx-auto">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mx-auto mb-5">
          <CheckCircle className="size-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Payment Received!
        </h1>
        <p className="text-zinc-500 mb-8 leading-relaxed">
          Thank you! Your payment has been confirmed and our research team has
          been notified. We&apos;ll be in touch shortly.
        </p>
      </div>
    );
  }

  if (postSign.kind === "awaiting_payment") {
    return (
      <div className="text-center py-16 max-w-md mx-auto space-y-6">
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
          <a href={postSign.payNowUrl} target="_blank" rel="noopener noreferrer">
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
    );
  }

  if (postSign.kind === "payment_required" && data) {
    return (
      <div className="max-w-md mx-auto py-8 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">
            Proposal Signed Successfully
          </h1>
          <p className="text-zinc-500">
            Please select a payment method to complete your order.
          </p>
        </div>
        <PaymentMethodSelector
          baseAmount={data.order.price}
          taxAmount={0}
          depositPercentage={data.payment.depositPercentage}
          paymentTerms={data.payment.terms}
          onProceed={handleCreateInvoice}
          isLoading={invoiceLoading}
        />
      </div>
    );
  }

  // ── Signature form ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => router.push(`/order-proposal/${token}`)}
        className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-[#FF8401] transition-colors"
      >
        <ArrowLeft className="size-4" />
        Back to Proposal
      </button>

      <div>
        <h1 className="text-xl font-bold text-zinc-900 mb-1">
          Sign Your Order Proposal
        </h1>
        <p className="text-sm text-zinc-500">
          Signing as{" "}
          <span className="font-medium text-zinc-700">{signer.name}</span>
          {" "}({signer.email})
        </p>
      </div>

      {data && (
        <Card className="bg-zinc-50/50">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="text-sm">
                <p className="text-zinc-500">Order</p>
                <p className="font-mono font-semibold text-[#FF8401]">
                  {data.order.orderNumber}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-zinc-500">Total</p>
                <p className="font-mono font-bold text-zinc-900">
                  {data.order.price.toLocaleString("en-US", {
                    style: "currency",
                    currency: "USD",
                    minimumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50">
              <PenLine className="size-4 text-[#FF8401]" />
            </div>
            <CardTitle className="text-lg">Your Signature</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="bg-orange-50/60 border border-orange-100 rounded-lg px-4 py-3">
            <p className="text-xs text-zinc-600 leading-relaxed">
              By signing below, I authorize Pi Surveying PLLC to perform the
              survey services described in this order and agree to the terms
              and conditions stated herein.
            </p>
          </div>

          <SignatureCapture
            onSignatureChange={(sig) => {
              setSignature(sig);
              if (sigError) setSigError(null);
            }}
            disabled={submitting}
          />
          {sigError && <p className="text-xs text-red-600">{sigError}</p>}

          {submitError && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              <AlertCircle className="size-4 shrink-0" />
              {submitError}
            </div>
          )}

          <Button
            onClick={handleSubmitSignature}
            disabled={submitting}
            className="w-full bg-[#FF8401] hover:bg-[#E67601] text-white h-11"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Processing…
              </>
            ) : (
              "Sign & Accept Order"
            )}
          </Button>

          <p className="text-xs text-zinc-400 text-center leading-relaxed">
            Your signature, IP address, and timestamp will be recorded for
            verification purposes.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
