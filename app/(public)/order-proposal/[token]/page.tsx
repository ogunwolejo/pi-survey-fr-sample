"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, Clock, CheckCircle, MapPin, FileText, DollarSign, CreditCard } from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";

// ── Types ────────────────────────────────────────────────────────────────────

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

type ErrorState =
  | { kind: "expired"; phone: string; email: string }
  | { kind: "invalid" }
  | { kind: "already_signed"; orderNumber?: string }
  | { kind: "generic"; message: string };

// ── Loading ──────────────────────────────────────────────────────────────────

function ProposalSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Skeleton className="h-36 w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-48" />
            </div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-11 w-full rounded-md" />
      </div>
    </div>
  );
}

// ── Error pages ──────────────────────────────────────────────────────────────

function ExpiredError({ phone, email }: { phone: string; email: string }) {
  return (
    <div className="text-center py-16 max-w-md mx-auto">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-amber-100 mx-auto mb-5">
        <Clock className="size-8 text-amber-600" />
      </div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-2">
        Proposal Link Expired
      </h1>
      <p className="text-zinc-500 mb-6 leading-relaxed">
        This proposal link is no longer valid. Please contact Pi Surveying to
        request a new link.
      </p>
      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-2 text-sm">
        <p className="text-zinc-600">
          Phone:{" "}
          <a href={`tel:${phone}`} className="text-[#FF8401] font-medium hover:underline">
            {phone}
          </a>
        </p>
        <p className="text-zinc-600">
          Email:{" "}
          <a href={`mailto:${email}`} className="text-[#FF8401] font-medium hover:underline">
            {email}
          </a>
        </p>
      </div>
    </div>
  );
}

function InvalidError() {
  return (
    <div className="text-center py-16">
      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-zinc-100 mx-auto mb-5">
        <AlertCircle className="size-8 text-zinc-400" />
      </div>
      <h1 className="text-2xl font-bold text-zinc-900 mb-2">Invalid Link</h1>
      <p className="text-zinc-500 max-w-sm mx-auto">
        This proposal link is not valid. Please check the link or contact
        Pi Surveying for assistance.
      </p>
    </div>
  );
}

function AlreadySignedView({ orderNumber }: { orderNumber?: string }) {
  return (
    <div className="text-center py-16 max-w-md mx-auto space-y-6">
      <div>
        <div className="flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mx-auto mb-5">
          <CheckCircle className="size-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Proposal Already Signed
        </h1>
        <p className="text-zinc-500 leading-relaxed">
          This order proposal has already been signed. Our team is working
          on your survey.
        </p>
      </div>
      {orderNumber && (
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-zinc-500">Order Number</span>
            <span className="font-mono font-bold text-[#FF8401]">{orderNumber}</span>
          </div>
        </div>
      )}
      <p className="text-zinc-900 font-medium">
        Thank you for choosing Pi Surveying
      </p>
    </div>
  );
}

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

export default function OrderProposalPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token ?? "";

  const [data, setData] = useState<OrderProposalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorState | null>(null);

  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");

  useEffect(() => {
    if (!token) return;

    setLoading(true);
    api
      .get<OrderProposalData>(`/api/order-proposals/${token}`, { authRequired: false })
      .then((res) => {
        setData(res.data);
        if (res.data.client.name) setSignerName(res.data.client.name);
        if (res.data.client.email) setSignerEmail(res.data.client.email);
        if (res.data.token.alreadyAccepted) {
          setError({
            kind: "already_signed",
            orderNumber: res.data.order.orderNumber,
          });
        }
      })
      .catch((err) => {
        if (err instanceof ApiClientError) {
          handleApiError(err, setError);
        } else {
          setError({ kind: "generic", message: "Something went wrong. Please try again later." });
        }
      })
      .finally(() => setLoading(false));
  }, [token]);

  function handleProceedToSign() {
    if (!signerName.trim() || !signerEmail.trim()) return;
    sessionStorage.setItem(
      `order-proposal-signer-${token}`,
      JSON.stringify({ name: signerName.trim(), email: signerEmail.trim() }),
    );
    router.push(`/order-proposal/${token}/sign`);
  }

  if (loading) return <ProposalSkeleton />;

  if (error) {
    switch (error.kind) {
      case "expired":
        return <ExpiredError phone={error.phone} email={error.email} />;
      case "invalid":
        return <InvalidError />;
      case "already_signed":
        return <AlreadySignedView orderNumber={error.orderNumber} />;
      case "generic":
        return (
          <div className="text-center py-16">
            <AlertCircle className="size-12 text-zinc-300 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-zinc-900 mb-2">Something Went Wrong</h1>
            <p className="text-zinc-500">{error.message}</p>
          </div>
        );
    }
  }

  if (!data) return null;

  const { order, payment, proposal } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-500">Prepared for</p>
          <p className="text-lg font-semibold text-zinc-900">{data.client.name}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-zinc-400 uppercase tracking-wider">Order Total</p>
          <p className="text-2xl font-bold font-mono text-[#FF8401]">
            {formatCurrency(order.price)}
          </p>
        </div>
      </div>

      {/* Order Details */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">
            Order Details
          </h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
                <FileText className="size-4 text-[#FF8401]" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Order Number</p>
                <p className="text-sm font-mono font-semibold text-zinc-900">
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
          </div>
        </CardContent>
      </Card>

      {/* Payment Info */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">
            Payment Information
          </h3>
          <div className="space-y-3">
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
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
                <CreditCard className="size-4 text-[#FF8401]" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Payment Terms</p>
                <p className="text-sm text-zinc-900">
                  {formatPaymentTerms(payment.terms, payment.required)}
                </p>
              </div>
            </div>
            {payment.required && payment.depositAmount > 0 && (
              <div className="bg-orange-50/60 border border-orange-100 rounded-lg px-4 py-3">
                <p className="text-sm text-zinc-700">
                  <span className="font-semibold">Deposit Due:</span>{" "}
                  {formatCurrency(payment.depositAmount)} ({payment.depositPercentage}%)
                </p>
              </div>
            )}
            <p className="text-xs text-zinc-400">
              Credit card payments include a {(payment.processingFee.cardRate * 100).toFixed(0)}% processing fee.
              ACH payments have no additional fee.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Terms */}
      <Card>
        <CardContent className="py-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">
            Terms & Conditions
          </h3>
          <p className="text-xs text-zinc-500 leading-relaxed">
            {proposal.termsAndConditions}
          </p>
        </CardContent>
      </Card>

      {/* Signer Info + Proceed */}
      <Card>
        <CardContent className="py-5 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">
            Accept & Sign
          </h3>
          <p className="text-xs text-zinc-500">
            Please confirm your name and email, then proceed to sign the proposal.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="signer-name" className="text-xs text-zinc-500">
                Full Name
              </Label>
              <Input
                id="signer-name"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                placeholder="Your full name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="signer-email" className="text-xs text-zinc-500">
                Email Address
              </Label>
              <Input
                id="signer-email"
                type="email"
                value={signerEmail}
                onChange={(e) => setSignerEmail(e.target.value)}
                placeholder="your@email.com"
              />
            </div>
          </div>
          <Button
            onClick={handleProceedToSign}
            disabled={!signerName.trim() || !signerEmail.trim()}
            className="w-full bg-[#FF8401] hover:bg-[#E67601] text-white h-11"
          >
            Proceed to Sign
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function handleApiError(err: ApiClientError, setError: (e: ErrorState) => void) {
  if (err.status === 410) {
    setError({
      kind: "expired",
      phone: "(312) 555-0100",
      email: "info@pisurveying.com",
    });
  } else if (err.status === 404) {
    setError({ kind: "invalid" });
  } else if (err.status === 409) {
    const details = err.details as { orderNumber?: string } | undefined;
    setError({ kind: "already_signed", orderNumber: details?.orderNumber });
  } else {
    setError({ kind: "generic", message: err.message });
  }
}
