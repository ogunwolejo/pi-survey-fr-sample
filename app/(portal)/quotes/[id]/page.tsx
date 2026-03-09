"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Clock,
  RefreshCw,
  FileText,
  Copy,
  Check,
  Maximize2,
} from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { QuoteStatus } from "@/src/enums/quote-status";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import {
  getLabelByValue,
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
} from "@/src/components/shared/form-constants";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Button } from "@/src/components/ui/button";
import { Separator } from "@/src/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { PropertyResearchSection } from "@/src/components/quotes/PropertyResearchSection";
import { VipBadge } from "@/src/components/quotes/VipBadge";
import { RushFeeIndicator } from "@/src/components/quotes/RushFeeIndicator";
import { PropertyMapWrapper } from "@/src/components/quotes/PropertyMapWrapper";
import { AltaTableAChecklist } from "@/src/components/quotes/AltaTableAChecklist";
import { PreferenceFormTracker } from "@/src/components/quotes/PreferenceFormTracker";
import { QuoteHistoryTab } from "@/src/components/quotes/QuoteHistoryTab";
import { EntityChat } from "@/src/components/chat/EntityChat";
import { useCurrentUser } from "@/src/hooks/useCurrentUser";
import { QuoteEditModal } from "@/src/components/quotes/QuoteEditModal";
import { CrossTeamQuoteRequest } from "@/src/components/quotes/CrossTeamQuoteRequest";
import { SendToClientDialog } from "@/src/components/quotes/SendToClientDialog";
import { PaymentRequirementCard } from "@/src/components/quotes/PaymentRequirementCard";
import { PaymentRecordCard } from "@/src/components/quotes/PaymentRecordCard";

interface QuoteClient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  email2?: string | null;
  phone: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  customerType?: string;
  vip?: boolean;
}

interface QuoteDetail {
  id: string;
  quoteNumber: string;
  status: string;
  // Client
  clientId: string;
  client?: QuoteClient | null;
  billingClientId?: string | null;
  billingClient?: QuoteClient | null;
  // Property address
  propertyAddressLine1: string;
  propertyAddressLine2?: string | null;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  propertyCounty?: string | null;
  pin: string;
  additionalPins?: string[];
  // Survey details
  surveyType?: string | null;
  propertyType?: string | null;
  closingDate?: string | null;
  // Onsite contact
  onsiteContactFirstName?: string | null;
  onsiteContactLastName?: string | null;
  onsiteContactPhone?: string | null;
  // Access & delivery
  lockedGates?: string | null;
  deliveryPreference?: string | null;
  legalDescription?: string | null;
  // Pricing
  price?: number | null;
  basePriceAtCreation?: number;
  priceOverrideReason?: string | null;
  estimatedTimeframe?: string | null;
  paymentTerms?: string | null;
  paymentRequired?: boolean | null;
  paymentRequiredReason?: string | null;
  expiryDate?: string | null;
  // Metadata
  source?: string;
  priority?: string;
  assignedTo?: string | null;
  internalNotes?: string | null;
  referralSource?: string | null;
  customerType?: string | null;
  team?: string;
  // Billing address
  billingAddressSameAsService?: boolean;
  billingAddressLine1?: string | null;
  billingAddressLine2?: string | null;
  billingCity?: string | null;
  billingState?: string | null;
  billingZip?: string | null;
  // Linked records
  order?: { id: string; orderNumber: string; jobs?: Array<{ id: string; jobNumber: string; status: string }> } | null;
  // Timestamps
  createdAt: string;
  updatedAt: string;
  // Property research
  lotSizeAcres?: number | null;
  lotShape?: string | null;
  drivewayType?: string | null;
  waterFeatures?: string | null;
  vegetationDensity?: string | null;
  subdivisionStatus?: string | null;
  structuresOnProperty?: string[];
  structuresOther?: string | null;
  accessIssues?: string | null;
  // Rush fee
  rushFeeApplied?: boolean;
  rushFeeAmount?: number | null;
  rushFeeWaived?: boolean;
  rushFeeWaivedReason?: string | null;
  // Price breakdown
  priceBreakdown?: {
    basePrice: number;
    lineItems: { key: string; label: string; amount: number }[];
    rushFee: number;
    totalPrice: number;
  } | null;
  // ALTA
  altaTableASelections?: {
    items?: Record<string, boolean>;
    item19InsuranceAmount?: number;
    customItems?: Array<{ id: string; description: string; selected: boolean }>;
    notes?: string;
  } | null;
  preferenceFormSentAt?: string | null;
  preferenceFormReceivedAt?: string | null;
  // Cross-team quoting
  crossTeamRequested?: boolean;
  crossTeamRequestedAt?: string | null;
  crossTeamRequestNotes?: string | null;
  // Payment record
  payment?: {
    id: string;
    baseAmount: number | null;
    taxAmount: number | null;
    processingFee: number | null;
    amount: number;
    paymentMethod: string;
    cardBrand?: string | null;
    cardLastFour?: string | null;
    transactionId?: string | null;
    paymentType?: string | null;
    paymentSource: string;
    orderId?: string | null;
    quoteId?: string | null;
    createdAt: string;
  } | null;
  // Pin location
  pinLatitude?: number | null;
  pinLongitude?: number | null;
}

interface StatusAction {
  label: string;
  nextStatus: string;
  variant: "default" | "outline" | "destructive";
}

const STATUS_ACTIONS: Record<string, StatusAction[]> = {
  [QuoteStatus.NEW]: [
    { label: "Mark Under Review", nextStatus: QuoteStatus.PENDING_REVIEW, variant: "default" },
    { label: "Decline", nextStatus: QuoteStatus.DECLINED, variant: "destructive" },
  ],
  [QuoteStatus.PENDING_REVIEW]: [
    { label: "Mark as Quoted", nextStatus: QuoteStatus.QUOTED, variant: "default" },
    { label: "Decline", nextStatus: QuoteStatus.DECLINED, variant: "destructive" },
  ],
  [QuoteStatus.QUOTED]: [
    { label: "Revert to Review", nextStatus: QuoteStatus.PENDING_REVIEW, variant: "outline" },
  ],
  [QuoteStatus.SENT]: [
    { label: "Mark Accepted", nextStatus: QuoteStatus.ACCEPTED, variant: "default" },
    { label: "Mark Declined", nextStatus: QuoteStatus.DECLINED, variant: "destructive" },
  ],
  [QuoteStatus.ACCEPTED]: [],
  [QuoteStatus.DECLINED]: [],
  [QuoteStatus.EXPIRED]: [],
};

const LOCKED_STATUSES: string[] = [QuoteStatus.QUOTED, QuoteStatus.SENT, QuoteStatus.ACCEPTED, QuoteStatus.DECLINED, QuoteStatus.EXPIRED];

function DetailSkeleton() {
  return (
    <div className="space-y-6 w-full">
      <Skeleton className="h-5 w-24" />
      <div className="space-y-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((i) => (
          <div key={i} className="border border-border rounded-lg p-6 space-y-3">
            <Skeleton className="h-5 w-32" />
            <Separator />
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 py-1">
      <dt className="text-sm text-muted-foreground shrink-0 w-28">{label}</dt>
      <dd className="text-sm text-foreground text-right flex-1">{value}</dd>
    </div>
  );
}

const PREVIEW_CHARS = 400;

function LegalDescriptionCard({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const wordCount = text.trim().split(/\s+/).length;
  const charCount = text.length;
  const isLong = charCount > PREVIEW_CHARS;
  const preview = isLong ? text.slice(0, PREVIEW_CHARS).trimEnd() : text;

  function handleCopy() {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="border border-border rounded-lg p-5 bg-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <h2 className="font-semibold text-foreground">Legal Description</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"} · {charCount.toLocaleString()} chars
          </span>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 px-2 gap-1.5 text-xs">
            {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          {isLong && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 px-2 gap-1.5 text-xs">
                  <Maximize2 className="w-3.5 h-3.5" />
                  View full
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
                <DialogHeader className="shrink-0">
                  <div className="flex items-center justify-between pr-6">
                    <DialogTitle>Legal Description</DialogTitle>
                    <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 px-2 gap-1.5 text-xs">
                      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Copied" : "Copy all"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {wordCount.toLocaleString()} words · {charCount.toLocaleString()} characters
                  </p>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto mt-2">
                  <pre className="text-sm text-foreground leading-relaxed whitespace-pre-wrap font-mono bg-muted/40 rounded-md p-4 border border-border">
                    {text}
                  </pre>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
      <Separator className="mb-3" />
      <div className="relative">
        <pre className="text-sm text-foreground leading-relaxed whitespace-pre-wrap font-mono bg-muted/40 rounded-md p-4 border border-border overflow-hidden" style={{ maxHeight: expanded ? "none" : "7.5rem" }}>
          {expanded || !isLong ? text : preview}
          {!expanded && isLong && "…"}
        </pre>
        {isLong && (
          <div className={`${expanded ? "" : "absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-muted/60 to-transparent rounded-b-md"} flex justify-center`}>
            <button
              onClick={() => setExpanded((v) => !v)}
              className={`${expanded ? "mt-2" : "absolute bottom-2"} text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors`}
            >
              {expanded ? "Show less" : "Show more"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuoteDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const currentUser = useCurrentUser();

  const [quote, setQuote] = useState<QuoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const pinSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePinPositionChange = useCallback(
    (lat: number, lng: number) => {
      if (!quote) return;
      if (pinSaveTimeoutRef.current) {
        clearTimeout(pinSaveTimeoutRef.current);
      }
      pinSaveTimeoutRef.current = setTimeout(async () => {
        try {
          await api.put(`/api/quotes/${id}`, { pinLatitude: lat, pinLongitude: lng });
          setQuote((prev) => prev ? { ...prev, pinLatitude: lat, pinLongitude: lng } : prev);
        } catch {
          console.error("Failed to save pin location");
        }
      }, 300);
    },
    [id, quote],
  );

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<QuoteDetail>(`/api/quotes/${id}`)
      .then((res) => setQuote(res.data))
      .catch((err) =>
        setError(err instanceof ApiClientError ? err.message : "Quote not found")
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusAction = async (nextStatus: string) => {
    if (!quote) return;
    setActionLoading(nextStatus);
    setActionError(null);
    try {
      const res = await api.put<QuoteDetail>(`/api/quotes/${id}/status`, {
        status: nextStatus,
      });
      setQuote(res.data);
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : "Action failed. Please try again."
      );
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (error ?? !quote) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="h-10 w-10 text-destructive/60 mb-3" />
        <p className="font-medium text-destructive">{error ?? "Quote not found"}</p>
        <Link
          href="/quotes"
          className="mt-4 inline-flex items-center gap-1 text-sm text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Quotes
        </Link>
      </div>
    );
  }

  const actions = STATUS_ACTIONS[quote.status] ?? [];
  const address = [
    quote.propertyAddressLine1,
    quote.propertyAddressLine2,
    [quote.propertyCity, quote.propertyState, quote.propertyZip].filter(Boolean).join(" "),
  ].filter(Boolean).join(", ") || "—";

  const clientName = quote.client
    ? `${quote.client.firstName} ${quote.client.lastName}`.trim()
    : "—";

  const refreshQuote = () => {
    api.get<QuoteDetail>(`/api/quotes/${id}`)
      .then((res) => setQuote(res.data))
      .catch(() => {});
  };

  const handleRefresh = () => {
    setRefreshing(true);
    api.get<QuoteDetail>(`/api/quotes/${id}`)
      .then((res) => setQuote(res.data))
      .catch(() => {})
      .finally(() => setRefreshing(false));
  };

  return (
    <div className="flex w-full gap-0">
      {/* ── Main content column ── */}
      <div className="flex-1 min-w-0 space-y-6 pr-0 xl:pr-6">
        {/* Breadcrumb */}
        <Link
          href="/quotes"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          All Quotes
        </Link>

        {/* Header row */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground tracking-tight font-mono">
                {quote.quoteNumber}
              </h1>
              <StatusBadge status={quote.status} />
              <VipBadge isVip={quote.client?.vip === true} />
            </div>
            <p className="text-muted-foreground text-sm">
              Created{" "}
              {new Date(quote.createdAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
              {quote.updatedAt !== quote.createdAt && (
                <>
                  {" · "}Updated {new Date(quote.updatedAt).toLocaleDateString()}
                </>
              )}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={handleRefresh}
              title="Refresh quote"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </Button>
            {!LOCKED_STATUSES.includes(quote.status) && !quote.order && (
              <QuoteEditModal quote={quote} onSaved={refreshQuote} />
            )}
            {!LOCKED_STATUSES.includes(quote.status) && (
              <CrossTeamQuoteRequest
                quoteId={quote.id}
                crossTeamRequested={quote.crossTeamRequested}
                onRequested={refreshQuote}
              />
            )}
            {(quote.status === QuoteStatus.QUOTED || quote.status === QuoteStatus.SENT) && (
              <Button
                size="sm"
                onClick={() => setSendDialogOpen(true)}
              >
                {quote.status === QuoteStatus.SENT ? "Resend to Client" : "Send to Client"}
              </Button>
            )}
            {actions.map((action) => (
              <Button
                key={action.nextStatus}
                variant={action.variant}
                size="sm"
                disabled={actionLoading !== null}
                onClick={() => handleStatusAction(action.nextStatus)}
              >
                {actionLoading === action.nextStatus ? "Updating…" : action.label}
              </Button>
            ))}
          </div>

          {/* Send to Client Dialog */}
          <SendToClientDialog
            quoteId={quote.id}
            quoteName={quote.quoteNumber}
            isOpen={sendDialogOpen}
            onOpenChange={setSendDialogOpen}
            onSuccess={refreshQuote}
            isResend={quote.status === QuoteStatus.SENT}
          />
        </div>

        {/* Action error */}
        {actionError && (
          <div className="rounded-lg border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {actionError}
          </div>
        )}

        <RushFeeIndicator
          entityType="quote"
          entityId={quote.id}
          closingDate={quote.closingDate}
          rushFeeApplied={quote.rushFeeApplied ?? false}
          rushFeeAmount={quote.rushFeeAmount}
          rushFeeWaived={quote.rushFeeWaived ?? false}
          rushFeeWaivedReason={quote.rushFeeWaivedReason}
          priceBreakdown={quote.priceBreakdown}
          onUpdated={refreshQuote}
        />

        {/* ── Summary cards row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <div className="border border-border rounded-lg p-5 bg-card">
            <h2 className="font-semibold text-foreground mb-3">Quote Summary</h2>
            <Separator className="mb-4" />
            <dl className="space-y-1">
              <InfoRow label="Survey Type" value={getLabelByValue(SURVEY_TYPE_OPTIONS, quote.surveyType)} />
              <InfoRow label="Property Type" value={getLabelByValue(PROPERTY_TYPE_OPTIONS, quote.propertyType)} />
              <InfoRow label="Customer Type" value={getLabelByValue(QUOTE_CUSTOMER_TYPE_OPTIONS, quote.customerType)} />
              <InfoRow
                label="Price"
                value={quote.price != null ? `$${Number(quote.price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}
              />
              <InfoRow label="Payment Terms" value={getLabelByValue(PAYMENT_TERMS_OPTIONS, quote.paymentTerms)} />
              <InfoRow label="Team" value={getLabelByValue(TEAM_OPTIONS, quote.team)} />
              <InfoRow label="Priority" value={quote.priority ?? "—"} />
              {quote.estimatedTimeframe && <InfoRow label="Timeframe" value={quote.estimatedTimeframe} />}
              {quote.expiryDate && (
                <InfoRow label="Expires" value={new Date(quote.expiryDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} />
              )}
            </dl>
          </div>

          <div className="border border-border rounded-lg p-5 bg-card">
            <h2 className="font-semibold text-foreground mb-3">Client</h2>
            <Separator className="mb-4" />
            <dl className="space-y-1">
              <InfoRow label="Name" value={clientName} />
              <InfoRow label="Email" value={quote.client?.email ?? "—"} />
              {quote.client?.email2 && <InfoRow label="Email 2" value={quote.client.email2} />}
              <InfoRow label="Phone" value={quote.client?.phone ?? "—"} />
              {quote.client?.addressLine1 && <InfoRow label="Address" value={[quote.client.addressLine1, quote.client.addressLine2, [quote.client.city, quote.client.state, quote.client.zipCode].filter(Boolean).join(" ")].filter(Boolean).join(", ")} />}
              {quote.client?.customerType && <InfoRow label="Type" value={quote.client.customerType} />}
            </dl>
          </div>

          <div className="border border-border rounded-lg p-5 bg-card">
            <h2 className="font-semibold text-foreground mb-3">Property Address</h2>
            <Separator className="mb-4" />
            <dl className="space-y-1">
              <InfoRow label="Address" value={quote.propertyAddressLine1 ?? "—"} />
              {quote.propertyAddressLine2 && <InfoRow label="Line 2" value={quote.propertyAddressLine2} />}
              <InfoRow label="City" value={quote.propertyCity ?? "—"} />
              <InfoRow label="State" value={quote.propertyState ?? "—"} />
              <InfoRow label="ZIP" value={quote.propertyZip ?? "—"} />
              <InfoRow label="County" value={getLabelByValue(COUNTY_OPTIONS, quote.propertyCounty)} />
              <InfoRow label="PIN" value={quote.pin ?? "—"} />
              {quote.additionalPins && quote.additionalPins.length > 0 && (
                <InfoRow label="Add'l PINs" value={quote.additionalPins.join(", ")} />
              )}
            </dl>
          </div>
        </div>

        {/* ── Payment Requirement ── */}
        {([QuoteStatus.QUOTED, QuoteStatus.SENT, QuoteStatus.ACCEPTED] as string[]).includes(quote.status) && (
          <PaymentRequirementCard
            paymentRequired={quote.paymentRequired ?? null}
            paymentRequiredReason={quote.paymentRequiredReason ?? null}
            paymentTerms={quote.paymentTerms ?? null}
            price={quote.price != null ? Number(quote.price) : 0}
          />
        )}

        {/* ── Payment Record ── */}
        {quote.payment ? (
          <PaymentRecordCard payment={quote.payment} />
        ) : (
          quote.status === QuoteStatus.SENT &&
          quote.paymentRequired === true &&
          quote.paymentTerms !== "post_closing" && (
            <div className="rounded-lg border border-border bg-muted/30 px-5 py-4">
              <p className="text-sm text-muted-foreground">Awaiting payment</p>
            </div>
          )
        )}

        {/* ── Full Quote Details ── */}
        <div className="border border-border rounded-lg p-5 bg-card">
          <h2 className="font-semibold text-foreground mb-3">Complete Quote Information</h2>
          <Separator className="mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-5">
            {/* Survey & Property */}
            <dl className="space-y-1.5">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Survey & Property</h3>
              <InfoRow label="Survey Type" value={getLabelByValue(SURVEY_TYPE_OPTIONS, quote.surveyType)} />
              <InfoRow label="Property Type" value={getLabelByValue(PROPERTY_TYPE_OPTIONS, quote.propertyType)} />
              {quote.closingDate && (
                <InfoRow label="Closing Date" value={new Date(quote.closingDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} />
              )}
              <InfoRow label="Locked Gates" value={getLabelByValue(LOCKED_GATES_OPTIONS, quote.lockedGates)} />
              <InfoRow label="Delivery" value={getLabelByValue(DELIVERY_PREFERENCE_OPTIONS, quote.deliveryPreference)} />
            </dl>

            {/* Onsite Contact */}
            <dl className="space-y-1.5">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Onsite Contact</h3>
              <InfoRow
                label="Name"
                value={
                  [quote.onsiteContactFirstName, quote.onsiteContactLastName].filter(Boolean).join(" ") || "—"
                }
              />
              <InfoRow label="Phone" value={quote.onsiteContactPhone ?? "—"} />
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 pt-3">Pricing</h3>
              <InfoRow
                label="Base Price"
                value={quote.basePriceAtCreation != null ? `$${Number(quote.basePriceAtCreation).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}
              />
              <InfoRow
                label="Quote Price"
                value={quote.price != null ? `$${Number(quote.price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—"}
              />
              {quote.priceOverrideReason && <InfoRow label="Override Reason" value={quote.priceOverrideReason} />}
            </dl>

            {/* Billing Address */}
            <dl className="space-y-1.5">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Billing Address</h3>
              {quote.billingAddressSameAsService ? (
                <p className="text-sm text-muted-foreground italic">Same as service address</p>
              ) : (
                <>
                  <InfoRow label="Address" value={quote.billingAddressLine1 ?? "—"} />
                  {quote.billingAddressLine2 && <InfoRow label="Line 2" value={quote.billingAddressLine2} />}
                  <InfoRow label="City" value={quote.billingCity ?? "—"} />
                  <InfoRow label="State" value={quote.billingState ?? "—"} />
                  <InfoRow label="ZIP" value={quote.billingZip ?? "—"} />
                </>
              )}
              {quote.referralSource && (
                <>
                  <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 pt-3">Other</h3>
                  <InfoRow label="Referral" value={quote.referralSource} />
                </>
              )}
              <InfoRow label="Source" value={quote.source ?? "—"} />
            </dl>
          </div>
        </div>

        {/* Legal Description */}
        {quote.legalDescription && <LegalDescriptionCard text={quote.legalDescription} />}

        {/* Property Map */}
        {quote.propertyAddressLine1 && (
          <div className="border border-border rounded-lg p-5 bg-card">
            <h2 className="font-semibold text-foreground mb-3">Property Map</h2>
            <Separator className="mb-4" />
            <PropertyMapWrapper
              address={address}
              initialPosition={
                quote.pinLatitude != null && quote.pinLongitude != null
                  ? { lat: Number(quote.pinLatitude), lng: Number(quote.pinLongitude) }
                  : null
              }
              onPositionChange={handlePinPositionChange}
            />
          </div>
        )}

        {/* Linked records */}
        {quote.order && (
          <div className="border border-border rounded-lg p-5 bg-card">
            <h2 className="font-semibold text-foreground mb-3">Linked Records</h2>
            <Separator className="mb-4" />
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Order</p>
                <Link
                  href={`/orders/${quote.order.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-mono text-primary hover:underline font-medium"
                >
                  {quote.order.orderNumber}
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
              {quote.order.jobs?.map((job) => (
                <div key={job.id}>
                  <p className="text-xs text-muted-foreground mb-1">Job</p>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-mono text-primary hover:underline font-medium"
                  >
                    {job.jobNumber}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Internal notes */}
        {quote.internalNotes && (
          <div className="border border-border rounded-lg p-5 bg-card">
            <h2 className="font-semibold text-foreground mb-3">Internal Notes</h2>
            <Separator className="mb-4" />
            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {quote.internalNotes}
            </p>
          </div>
        )}

        {/* Property Research Section */}
        <PropertyResearchSection
          entityType="quote"
          entityId={quote.id}
          status={quote.status}
          currentPrice={quote.price ?? undefined}
          priority={quote.priority}
          rushFeeApplied={quote.rushFeeApplied}
          initialData={{
            lotSizeAcres: quote.lotSizeAcres,
            lotShape: quote.lotShape,
            drivewayType: quote.drivewayType,
            waterFeatures: quote.waterFeatures,
            vegetationDensity: quote.vegetationDensity,
            subdivisionStatus: quote.subdivisionStatus,
            structuresOnProperty: quote.structuresOnProperty ?? [],
            structuresOther: quote.structuresOther,
            accessIssues: quote.accessIssues,
          }}
          county={quote.propertyCounty ?? undefined}
          savedBreakdown={quote.priceBreakdown ?? undefined}
          onSaved={refreshQuote}
          locked={!!quote.order}
        />

        {/* ALTA / Complex Survey Requirements — Collapsible */}
        <AltaCollapsibleSection
          quote={quote}
          quoteId={quote.id}
          onRefresh={refreshQuote}
        />

        {/* Change History — Collapsible */}
        <HistoryCollapsibleSection quoteId={id} />
      </div>

      {/* ── Chat Sidebar ── */}
      <div className="hidden xl:flex flex-col w-[380px] shrink-0 border-l border-border sticky top-0 self-start h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold text-foreground text-sm">Team Chat</h2>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <EntityChat entityType="quote" entityId={id} currentUserId={currentUser?.userId} />
        </div>
      </div>

      {/* Mobile activity — shown below content on smaller screens */}
      <MobileActivityPanel quoteId={id} currentUserId={currentUser?.userId} />
    </div>
  );
}

function MobileActivityPanel({ quoteId, currentUserId }: { quoteId: string; currentUserId?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="xl:hidden fixed bottom-4 right-4 z-40">
      {open && (
        <div className="absolute bottom-14 right-0 w-[min(380px,calc(100vw-2rem))] h-[500px] border border-border rounded-lg bg-card shadow-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <h2 className="font-semibold text-foreground text-sm">Team Chat</h2>
            </div>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground text-lg leading-none"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <EntityChat entityType="quote" entityId={quoteId} currentUserId={currentUserId} />
          </div>
        </div>
      )}
      <Button
        size="icon"
        className="h-12 w-12 rounded-full shadow-lg"
        onClick={() => setOpen((prev) => !prev)}
      >
        <MessageSquare className="h-5 w-5" />
      </Button>
    </div>
  );
}

function HistoryCollapsibleSection({ quoteId }: { quoteId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-border rounded-lg bg-card">
      <button
        type="button"
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors"
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold text-foreground">Record History</h2>
        </div>
        {open ? (
          <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
        )}
      </button>

      {open && (
        <div className="border-t border-border px-5 py-5 h-[500px] overflow-y-auto">
          <QuoteHistoryTab quoteId={quoteId} />
        </div>
      )}
    </div>
  );
}

function AltaCollapsibleSection({
  quote,
  quoteId,
  onRefresh,
}: {
  quote: QuoteDetail;
  quoteId: string;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(false);

  if (quote.surveyType !== "alta" && quote.surveyType !== "topographic") {
    return null;
  }

  return (
    <div className="border border-border rounded-lg bg-card overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/50 transition-colors"
        onClick={() => setOpen((prev) => !prev)}
      >
        <div className="text-left">
          <h2 className="font-semibold text-foreground">ALTA / Complex Survey Requirements</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            For ALTA and topographic surveys, capture client requirements before quoting.
          </p>
        </div>
        {open ? (
          <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
        )}
      </button>

      {open && (
        <div className="border-t border-border px-5 py-5 space-y-5">
          <PreferenceFormTracker
            quoteId={quoteId}
            status={quote.status}
            sentAt={quote.preferenceFormSentAt}
            receivedAt={quote.preferenceFormReceivedAt}
            onUpdated={onRefresh}
          />
          <Separator />
          <AltaTableAChecklist
            quoteId={quoteId}
            status={quote.status}
            initialSelections={quote.altaTableASelections ?? undefined}
            onSaved={onRefresh}
          />
        </div>
      )}
    </div>
  );
}
