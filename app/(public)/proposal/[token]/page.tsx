"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, Clock, CheckCircle } from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { Skeleton } from "@/src/components/ui/skeleton";

import type { ProposalData } from "@/src/components/proposal/types";
import { ProposalBody } from "@/src/components/proposal/ProposalBody";
import { ProposalPaymentSection } from "@/src/components/proposal/ProposalPaymentSection";
import { ProposalSignature } from "@/src/components/proposal/ProposalSignature";

// ── Error state types ────────────────────────────────────────────────────────

type ErrorState =
  | { kind: "expired"; phone: string; email: string }
  | { kind: "invalid" }
  | { kind: "already_accepted"; orderNumber?: string; quoteNumber?: string }
  | { kind: "generic"; message: string };

// ── Loading skeleton ─────────────────────────────────────────────────────────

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

// ── Error pages ─────────────────────────────────────────────────────────────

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
        request a new proposal.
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

function AlreadyAcceptedView({ orderNumber, quoteNumber }: { orderNumber?: string; quoteNumber?: string }) {
  return (
    <div className="text-center py-16 max-w-md mx-auto space-y-6">
      <div>
        <div className="flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mx-auto mb-5">
          <CheckCircle className="size-10 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">
          Proposal Accepted
        </h1>
        <p className="text-zinc-500 leading-relaxed">
          This proposal has already been signed and accepted. Our team is working
          on your survey.
        </p>
      </div>

      {(quoteNumber || orderNumber) && (
        <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-3">
          {quoteNumber && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Quote Reference</span>
              <span className="font-mono font-medium text-zinc-900">{quoteNumber}</span>
            </div>
          )}
          {orderNumber && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Order Number</span>
              <span className="font-mono font-bold text-[#FF8401]">{orderNumber}</span>
            </div>
          )}
        </div>
      )}

      <p className="text-zinc-900 font-medium">
        Thank you for choosing Pi Surveying
      </p>

      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-2 text-sm">
        <p className="text-zinc-500 font-medium mb-2">Questions? Contact us:</p>
        <p className="text-zinc-600">
          Phone:{" "}
          <a href="tel:+18475551234" className="text-[#FF8401] font-medium hover:underline">
            (847) 555-1234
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

// ── Main page ────────────────────────────────────────────────────────────────

export default function ProposalPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";

  const [data, setData] = useState<ProposalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorState | null>(null);

  useEffect(() => {
    if (!token) return;

    setLoading(true);
    api
      .get<ProposalData>(`/api/proposal/${token}`, { authRequired: false })
      .then((res) => {
        setData(res.data);
        if (res.data.token.alreadyAccepted) {
          setError({
            kind: "already_accepted",
            quoteNumber: res.data.quote.quoteNumber,
          });
        }
      })
      .catch((err) => {
        if (err instanceof ApiClientError) {
          handleApiError(err, setError);
        } else {
          setError({
            kind: "generic",
            message: "Something went wrong. Please try again later.",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <ProposalSkeleton />;

  if (error) {
    switch (error.kind) {
      case "expired":
        return <ExpiredError phone={error.phone} email={error.email} />;
      case "invalid":
        return <InvalidError />;
      case "already_accepted":
        return <AlreadyAcceptedView orderNumber={error.orderNumber} quoteNumber={error.quoteNumber} />;
      case "generic":
        return (
          <div className="text-center py-16">
            <AlertCircle className="size-12 text-zinc-300 mx-auto mb-4" />
            <h1 className="text-xl font-bold text-zinc-900 mb-2">
              Something Went Wrong
            </h1>
            <p className="text-zinc-500">{error.message}</p>
          </div>
        );
    }
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-500">Prepared for</p>
          <p className="text-lg font-semibold text-zinc-900">
            {data.client.name}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-zinc-400 uppercase tracking-wider">
            Quote Total
          </p>
          <p className="text-2xl font-bold font-mono text-[#FF8401]">
            {data.quote.price.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
              minimumFractionDigits: 2,
            })}
          </p>
        </div>
      </div>

      <ProposalBody
        quote={data.quote}
        termsAndConditions={data.proposal.termsAndConditions}
      />

      <ProposalPaymentSection
        payment={data.payment}
        totalPrice={data.quote.price}
      />

      <ProposalSignature isSigned={false} />
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function handleApiError(
  err: ApiClientError,
  setError: (e: ErrorState) => void,
) {
  if (err.status === 410) {
    setError({
      kind: "expired",
      phone: "Contact Pi Surveying",
      email: "info@pisurveying.com",
    });
  } else if (err.status === 404) {
    setError({ kind: "invalid" });
  } else if (err.status === 409) {
    const details = err.details as { orderNumber?: string; quoteNumber?: string } | undefined;
    setError({
      kind: "already_accepted",
      orderNumber: details?.orderNumber,
      quoteNumber: details?.quoteNumber,
    });
  } else {
    setError({ kind: "generic", message: err.message });
  }
}
