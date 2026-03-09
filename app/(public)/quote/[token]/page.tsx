"use client";

import type { ReactNode } from "react";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { z } from "zod";
import { CheckCircle, AlertCircle } from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { QuoteStatus } from "@/src/enums/quote-status";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";

// ── Types ─────────────────────────────────────────────────────────────────────

interface QuotePublic {
  id: string;
  quoteNumber: string;
  status: string;
  clientName: string;
  propertyAddress: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  surveyType: string;
  price: number;
  paymentTerms?: string;
  expiresAt?: string;
  notes?: string;
}

interface SupplementalData {
  closingDate: string;
  onsiteContact: string;
  onsitePhone: string;
  deliveryPreference: string;
  hasLockedGates: boolean;
  gateCode: string;
  accessNotes: string;
}

// ── Zod schemas ───────────────────────────────────────────────────────────────

const supplementalSchema = z.object({
  closingDate: z.string().optional(),
  onsiteContact: z.string().min(2, "Onsite contact name is required"),
  onsitePhone: z.string().min(10, "Enter a valid phone number"),
  deliveryPreference: z.string().min(1, "Select a delivery preference"),
  hasLockedGates: z.boolean(),
  gateCode: z.string().optional(),
  accessNotes: z.string().optional(),
});

// ── Constants ─────────────────────────────────────────────────────────────────

const STEPS = [
  { label: "Review" },
  { label: "Sign" },
  { label: "Details" },
  { label: "Confirm" },
] as const;

// ── Helper components ─────────────────────────────────────────────────────────

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-zinc-700">{label}</Label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function QuoteDetailRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="py-3 border-b border-zinc-100 last:border-0">
      <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-0.5">
        {label}
      </p>
      <p
        className={
          highlight
            ? "text-xl font-bold text-[#FF8401] font-mono"
            : "text-sm font-medium text-zinc-900"
        }
      >
        {value}
      </p>
    </div>
  );
}

function StepProgress({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center mb-8">
      {STEPS.map((s, i) => {
        const isActive = i === currentStep;
        const isComplete = i < currentStep;
        return (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div
              className={`flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? "text-[#FF8401]"
                  : isComplete
                  ? "text-green-600"
                  : "text-zinc-300"
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                  isActive
                    ? "border-[#FF8401] bg-orange-50 text-[#FF8401]"
                    : isComplete
                    ? "border-green-500 bg-green-50 text-green-600"
                    : "border-zinc-200 bg-white text-zinc-400"
                }`}
              >
                {isComplete ? "✓" : i + 1}
              </div>
              <span className="text-xs font-medium hidden sm:block">{s.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`flex-1 h-0.5 mx-2 sm:mx-3 transition-colors ${
                  i < currentStep ? "bg-green-400" : "bg-zinc-200"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function QuoteAcceptancePage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";

  // Quote data
  const [quote, setQuote] = useState<QuotePublic | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Step tracking
  const [step, setStep] = useState(0);

  // Step 1 — signature
  const [signatureName, setSignatureName] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [signLoading, setSignLoading] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);

  // Step 2 — supplemental details
  const [supplemental, setSupplemental] = useState<SupplementalData>({
    closingDate: "",
    onsiteContact: "",
    onsitePhone: "",
    deliveryPreference: "standard",
    hasLockedGates: false,
    gateCode: "",
    accessNotes: "",
  });
  const [suppErrors, setSuppErrors] = useState<Record<string, string>>({});
  const [suppLoading, setSuppLoading] = useState(false);
  const [suppError, setSuppError] = useState<string | null>(null);

  // Step 3 — confirmation
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  // ── Fetch quote ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!token) return;
    setLoadingQuote(true);
    api
      .get<QuotePublic>(`/api/quote/${token}`, { authRequired: false })
      .then((res) => setQuote(res.data))
      .catch((err) =>
        setQuoteError(
          err instanceof ApiClientError ? err.message : "Quote not found or link has expired"
        )
      )
      .finally(() => setLoadingQuote(false));
  }, [token]);

  // ── Step 1: sign contract ────────────────────────────────────────────────────
  async function handleSign() {
    if (!signatureName.trim()) {
      setSignError("Please type your full name to sign");
      return;
    }
    if (!agreed) {
      setSignError("You must agree to the terms to continue");
      return;
    }
    setSignLoading(true);
    setSignError(null);

    try {
      await api.post(
        `/api/quote/${token}/sign`,
        { signature: signatureName, agreedAt: new Date().toISOString() },
        { authRequired: false }
      );
      setStep(2);
    } catch (err) {
      setSignError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to process signature. Please try again."
      );
    } finally {
      setSignLoading(false);
    }
  }

  // ── Step 2: submit supplemental ─────────────────────────────────────────────
  async function handleSupplementalSubmit() {
    const result = supplementalSchema.safeParse(supplemental);
    if (!result.success) {
      const errs: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (key !== undefined) errs[String(key)] = issue.message;
      });
      setSuppErrors(errs);
      return;
    }

    setSuppErrors({});
    setSuppLoading(true);
    setSuppError(null);

    try {
      const res = await api.post<{ orderNumber: string }>(
        `/api/quote/${token}/accept`,
        { supplemental },
        { authRequired: false }
      );
      setOrderNumber(res.data.orderNumber);
      setStep(3);
    } catch (err) {
      setSuppError(
        err instanceof ApiClientError
          ? err.message
          : "Submission failed. Please try again."
      );
    } finally {
      setSuppLoading(false);
    }
  }

  // ── Loading state ────────────────────────────────────────────────────────────
  if (loadingQuote) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-5 w-32" />
        <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────────
  if (quoteError ?? !quote) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="h-12 w-12 text-zinc-300 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-zinc-900 mb-2">Quote Not Found</h1>
        <p className="text-zinc-500">
          {quoteError ?? "This quote link is invalid or has expired."}
        </p>
        <p className="mt-4 text-sm text-zinc-400">
          Please contact Pi Surveying if you believe this is an error.
        </p>
      </div>
    );
  }

  // ── Already accepted ─────────────────────────────────────────────────────────
  if (quote.status === QuoteStatus.ACCEPTED && step < 3) {
    return (
      <div className="text-center py-16">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-xl font-bold text-zinc-900 mb-2">Quote Already Accepted</h1>
        <p className="text-zinc-500">
          This quote has already been accepted and an order has been created.
        </p>
      </div>
    );
  }

  const fullAddress = quote.propertyAddress
    ? `${quote.propertyAddress.street}, ${quote.propertyAddress.city}, ${quote.propertyAddress.state} ${quote.propertyAddress.zip}`
    : "—";

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-mono text-zinc-400 mb-0.5">{quote.quoteNumber}</p>
        <h1 className="text-2xl font-bold text-zinc-900">Review &amp; Accept Your Quote</h1>
      </div>

      <StepProgress currentStep={step} />

      <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">

        {/* ── Step 0: Review ───────────────────────────────────────────────── */}
        {step === 0 && (
          <div className="p-6 sm:p-8">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-zinc-900">Quote Summary</h2>
              <p className="text-sm text-zinc-500 mt-0.5">
                Please review the details carefully before proceeding.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
              <QuoteDetailRow label="Client" value={quote.clientName} />
              <QuoteDetailRow label="Survey Type" value={quote.surveyType} />
              <QuoteDetailRow label="Property Address" value={fullAddress} />
              <QuoteDetailRow
                label="Quoted Price"
                value={`$${Number(quote.price).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
                highlight
              />
              {quote.paymentTerms && (
                <QuoteDetailRow label="Payment Terms" value={quote.paymentTerms} />
              )}
              {quote.expiresAt && (
                <QuoteDetailRow
                  label="Quote Expires"
                  value={new Date(quote.expiresAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                />
              )}
            </div>

            {quote.notes && (
              <div className="mt-5 bg-amber-50 border border-amber-100 rounded-lg p-4">
                <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">
                  Notes from Pi Surveying
                </p>
                <p className="text-sm text-amber-900">{quote.notes}</p>
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-zinc-100 flex justify-end">
              <Button
                onClick={() => setStep(1)}
                className="bg-[#FF8401] hover:bg-[#E67601] text-white"
              >
                Accept &amp; Continue →
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 1: Sign ─────────────────────────────────────────────────── */}
        {step === 1 && (
          <div className="p-6 sm:p-8">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-zinc-900">Sign Agreement</h2>
              <p className="text-sm text-zinc-500 mt-0.5">
                Please read and sign the services agreement below.
              </p>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-5 text-sm text-zinc-700 space-y-3 max-h-56 overflow-y-auto leading-relaxed">
              <p className="font-semibold text-zinc-900 text-base">
                Surveying Services Agreement
              </p>
              <p>
                By signing this agreement, you authorize Pi Surveying to perform the
                land survey services described in Quote{" "}
                <strong>{quote.quoteNumber}</strong>. You agree to pay the quoted
                amount of{" "}
                <strong>
                  $
                  {Number(quote.price).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>{" "}
                upon completion of services in accordance with the agreed payment
                terms.
              </p>
              <p>
                Survey results will be delivered in compliance with applicable state
                laws and professional surveying standards. Pi Surveying will make
                reasonable efforts to complete services within the agreed timeframe.
              </p>
              <p>
                The client is responsible for arranging property access. Delays caused
                by inaccessibility are not the responsibility of Pi Surveying. Any
                material changes to project scope may affect final price and timeline
                and will be communicated before proceeding.
              </p>
              <p className="text-xs text-zinc-400 pt-2 border-t border-zinc-200">
                {/* TODO: Replace with full e-signature canvas in production build */}
                Typed name below serves as electronic signature. Full canvas-based
                e-signature module to be integrated in production.
              </p>
            </div>

            <div className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label className="text-sm font-medium text-zinc-700">
                  Full Legal Name — Typed Signature *
                </Label>
                <Input
                  value={signatureName}
                  onChange={(e) => setSignatureName(e.target.value)}
                  placeholder="Type your full legal name"
                  className="font-serif text-base"
                />
                {signatureName && (
                  <p className="text-xs text-zinc-400">
                    Electronically signed as:{" "}
                    <em className="text-zinc-700 font-medium">{signatureName}</em>
                  </p>
                )}
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="agree-terms"
                  checked={agreed}
                  onCheckedChange={(checked) => setAgreed(Boolean(checked))}
                  className="mt-0.5"
                />
                <label
                  htmlFor="agree-terms"
                  className="text-sm text-zinc-600 cursor-pointer leading-relaxed"
                >
                  I have read, understood, and agree to the Surveying Services
                  Agreement above.
                </label>
              </div>
            </div>

            {signError && (
              <div className="mt-4 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {signError}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-zinc-100 flex justify-between">
              <Button variant="outline" onClick={() => setStep(0)}>
                ← Back
              </Button>
              <Button
                onClick={handleSign}
                disabled={signLoading}
                className="bg-[#FF8401] hover:bg-[#E67601] text-white min-w-[120px]"
              >
                {signLoading ? "Processing…" : "Continue →"}
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 2: Supplemental Details ─────────────────────────────────── */}
        {step === 2 && (
          <div className="p-6 sm:p-8">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-zinc-900">
                Property Access Details
              </h2>
              <p className="text-sm text-zinc-500 mt-0.5">
                Help us plan and schedule your survey efficiently.
              </p>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Closing Date" error={suppErrors["closingDate"]}>
                  <Input
                    type="date"
                    value={supplemental.closingDate}
                    onChange={(e) =>
                      setSupplemental((s) => ({ ...s, closingDate: e.target.value }))
                    }
                  />
                </FormField>
                <FormField
                  label="Delivery Preference *"
                  error={suppErrors["deliveryPreference"]}
                >
                  <Select
                    value={supplemental.deliveryPreference}
                    onValueChange={(v) =>
                      setSupplemental((s) => ({ ...s, deliveryPreference: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select delivery" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">
                        Standard (7–10 business days)
                      </SelectItem>
                      <SelectItem value="rush">
                        Rush (3–5 business days, +fee)
                      </SelectItem>
                      <SelectItem value="urgent">
                        Urgent (1–2 business days, +fee)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField
                  label="Onsite Contact Name *"
                  error={suppErrors["onsiteContact"]}
                >
                  <Input
                    value={supplemental.onsiteContact}
                    onChange={(e) =>
                      setSupplemental((s) => ({
                        ...s,
                        onsiteContact: e.target.value,
                      }))
                    }
                    placeholder="Person who can provide access"
                  />
                </FormField>
                <FormField
                  label="Onsite Contact Phone *"
                  error={suppErrors["onsitePhone"]}
                >
                  <Input
                    type="tel"
                    value={supplemental.onsitePhone}
                    onChange={(e) =>
                      setSupplemental((s) => ({
                        ...s,
                        onsitePhone: e.target.value,
                      }))
                    }
                    placeholder="(555) 000-0000"
                  />
                </FormField>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="locked-gates"
                    checked={supplemental.hasLockedGates}
                    onCheckedChange={(checked) =>
                      setSupplemental((s) => ({
                        ...s,
                        hasLockedGates: Boolean(checked),
                      }))
                    }
                  />
                  <label
                    htmlFor="locked-gates"
                    className="text-sm font-medium text-zinc-700 cursor-pointer"
                  >
                    Property has locked gates or restricted access
                  </label>
                </div>

                {supplemental.hasLockedGates && (
                  <FormField
                    label="Gate Code / Access Instructions"
                    error={suppErrors["gateCode"]}
                  >
                    <Input
                      value={supplemental.gateCode}
                      onChange={(e) =>
                        setSupplemental((s) => ({ ...s, gateCode: e.target.value }))
                      }
                      placeholder="Access code or instructions"
                    />
                  </FormField>
                )}

                <FormField
                  label="Additional Access Notes"
                  error={suppErrors["accessNotes"]}
                >
                  <Input
                    value={supplemental.accessNotes}
                    onChange={(e) =>
                      setSupplemental((s) => ({
                        ...s,
                        accessNotes: e.target.value,
                      }))
                    }
                    placeholder="Dogs on property, best entrance, etc. (optional)"
                  />
                </FormField>
              </div>
            </div>

            {suppError && (
              <div className="mt-4 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {suppError}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-zinc-100 flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                ← Back
              </Button>
              <Button
                onClick={handleSupplementalSubmit}
                disabled={suppLoading}
                className="bg-[#FF8401] hover:bg-[#E67601] text-white min-w-[140px]"
              >
                {suppLoading ? "Processing…" : "Complete Order →"}
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 3: Confirmation ─────────────────────────────────────────── */}
        {step === 3 && (
          <div className="p-6 sm:p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-5">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-zinc-900 mb-2">Order Confirmed!</h2>
            <p className="text-zinc-500 mb-8 max-w-sm mx-auto">
              Thank you for choosing Pi Surveying. Your order has been created and our
              team will be in touch soon to coordinate scheduling.
            </p>

            {orderNumber && (
              <div className="inline-block bg-orange-50 border border-orange-200 rounded-xl px-8 py-5 mb-5">
                <p className="text-xs font-medium text-orange-700 uppercase tracking-wider mb-1">
                  Order Number
                </p>
                <p className="text-3xl font-mono font-bold text-[#FF8401]">
                  {orderNumber}
                </p>
              </div>
            )}

            <p className="text-sm text-zinc-400">
              A confirmation email will be sent shortly with next steps and scheduling
              information.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
