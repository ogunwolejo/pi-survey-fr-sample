"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  CreditCard,
  Users,
  Zap,
  FileText,
  ChevronRight,
  StickyNote,
  AlertTriangle,
  Loader2,
  MessageSquare,
  DollarSign,
  UserCircle,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Maximize2,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import { OrderStatus } from "@/src/enums/order-status";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Badge } from "@/src/components/ui/badge";
import { Separator } from "@/src/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/src/components/ui/dialog";
import { DocumentUpload, type UploadedDocument } from "@/src/components/orders/DocumentUpload";
import { DocumentsTab as ResearchDocumentsTab } from "@/src/components/orders/DocumentsTab";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { PropertyResearchSection } from "@/src/components/quotes/PropertyResearchSection";
import { PropertyMapWrapper } from "@/src/components/quotes/PropertyMapWrapper";
import { RushFeeIndicator } from "@/src/components/quotes/RushFeeIndicator";
import { OrderHistoryTab } from "@/src/components/orders/OrderHistoryTab";
import { useCurrentUser } from "@/src/hooks/useCurrentUser";
import { EntityChat } from "@/src/components/chat/EntityChat";
import { OrderEditModal } from "@/src/components/orders/OrderEditModal";
import { SendOrderToClientButton } from "@/src/components/orders/SendOrderToClientButton";
import { PaymentIndicator } from "@/src/components/orders/PaymentIndicator";
import { ResearchFieldsSection } from "@/src/components/orders/ResearchFieldsSection";
import { OrderPaymentSection } from "@/src/components/payments/OrderPaymentSection";
import {
  getLabelByValue,
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  CLIENT_CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
  PRIORITY_OPTIONS_ALL,
} from "@/src/components/shared/form-constants";

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderClient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  email2?: string | null;
  phone?: string;
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  customerType?: string;
  vip?: boolean;
}

interface OrderQuote {
  id: string;
  quoteNumber: string;
  status: string;
  price?: number | string | null;
  basePriceAtCreation?: number | string | null;
  priceOverrideReason?: string | null;
  paymentTerms?: string | null;
  customerType?: string | null;
  surveyType?: string | null;
  propertyType?: string | null;
  estimatedTimeframe?: string | null;
  rushFeeApplied?: boolean;
  rushFeeAmount?: number | string | null;
  rushFeeWaived?: boolean;
  rushFeeWaivedReason?: string | null;
  priceBreakdown?: {
    basePrice: number;
    lineItems: { key: string; label: string; amount: number }[];
    rushFee: number;
    totalPrice: number;
  } | null;
  paymentRequired?: boolean | null;
  paymentRequiredReason?: string | null;
  closingDate?: string | null;
  expiryDate?: string | null;
  source?: string;
  priority?: string;
  team?: string;
  referralSource?: string | null;
  internalNotes?: string | null;
  billingAddressSameAsService?: boolean;
  billingAddressLine1?: string | null;
  billingAddressLine2?: string | null;
  billingCity?: string | null;
  billingState?: string | null;
  billingZip?: string | null;
  lotSizeAcres?: number | string | null;
  lotShape?: string | null;
  drivewayType?: string | null;
  waterFeatures?: string | null;
  vegetationDensity?: string | null;
  subdivisionStatus?: string | null;
  structuresOnProperty?: string[];
  structuresOther?: string | null;
  accessIssues?: string | null;
  client?: OrderClient | null;
  billingClient?: OrderClient | null;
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
    createdAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

interface OrderJob {
  id: string;
  jobNumber: string;
  status: string;
}

interface OrderInvoice {
  id: string;
  invoiceNumber: string;
  status: string;
  totalAmount: number;
  balanceDue: number;
}

interface OrderPayment {
  id: string;
  amount: number | string;
  baseAmount?: number | string | null;
  taxAmount?: number | string | null;
  processingFee?: number | string | null;
  paymentMethod: string;
  cardBrand?: string | null;
  cardLastFour?: string | null;
  transactionId?: string | null;
  paymentType?: string | null;
  paymentSource: string;
  createdAt: string;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  orderType: string;
  surveyType: string;
  paymentTerms: string;
  price: number;
  team: string;
  isRush: boolean;
  rushFeeAmount?: number | string | null;
  rushFeeWaived?: boolean;
  rushFeeWaivedReason?: string | null;
  priority: string;
  source: string;
  propertyAddressLine1: string;
  propertyAddressLine2?: string;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  propertyCounty: string;
  pin: string;
  additionalPins: string[];
  propertyType?: string;
  closingDate?: string;
  requestedDate?: string;
  dueDate?: string;
  dropDeadDate?: string;
  internalClosingDate?: string;
  internalNotes?: string;
  referralSource?: string;
  legalDescription?: string;
  deliveryPreference?: string;
  lockedGates?: string;
  onsiteContactFirstName?: string;
  onsiteContactLastName?: string;
  onsiteContactPhone?: string;
  suppressClientEmails: boolean;
  createdAt: string;
  updatedAt: string;
  client: OrderClient;
  billingClient?: OrderClient;
  quote?: OrderQuote;
  jobs: OrderJob[];
  invoices: OrderInvoice[];
  payments?: OrderPayment[];
  lotSizeAcres?: number | string | null;
  lotShape?: string | null;
  drivewayType?: string | null;
  waterFeatures?: string | null;
  vegetationDensity?: string | null;
  subdivisionStatus?: string | null;
  structuresOnProperty?: string[];
  structuresOther?: string | null;
  accessIssues?: string | null;
  basePriceAtCreation?: number | string | null;
  priceBreakdown?: {
    basePrice: number;
    lineItems: { key: string; label: string; amount: number }[];
    rushFee: number;
    totalPrice: number;
  } | null;
  priceOverrideReason?: string | null;
  paymentRequired?: boolean | null;
  pinLatitude?: number | null;
  pinLongitude?: number | null;
  proposalSigned?: boolean;
  paymentInfo?: {
    status: "paid" | "partial" | "unpaid";
    amountPaid: number;
    totalAmount: number;
    percentage: number;
    paymentTermsLabel: string;
  } | null;
  researchFields?: {
    id: string;
    fieldName: string;
    fieldValue: string;
    createdBy: string | null;
    createdByUser: { id: string; name: string } | null;
    createdAt: string;
    updatedAt: string;
  }[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(date?: string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCurrency(amount: number | string | null | undefined): string {
  if (amount == null) return "—";
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function toLabel(raw: string | null | undefined): string {
  if (!raw) return "—";
  return raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function getUserRole(): string {
  if (typeof window === "undefined") return "";
  try {
    const token = localStorage.getItem("pi_auth_token");
    if (!token) return "";
    const payload = JSON.parse(atob(token.split(".")[1]!)) as { role?: string };
    return payload.role ?? "";
  } catch {
    return "";
  }
}

const ADMIN_ROLES = new Set(["super_admin", "admin", "office_manager"]);
const ORDER_STATUS_ROLES = new Set(["super_admin", "admin", "office_manager", "pls_reviewer"]);

const ORDER_TRANSITIONS: Record<string, string[]> = {
  [OrderStatus.DRAFT]: [OrderStatus.NEW],
  [OrderStatus.NEW]: [OrderStatus.PENDING_REVIEW],
  [OrderStatus.PENDING_REVIEW]: [OrderStatus.RESEARCH_QUEUED],
  [OrderStatus.PENDING_CONTRACT]: [],
  [OrderStatus.PENDING_PAYMENT]: [],
  [OrderStatus.RESEARCH_QUEUED]: [OrderStatus.RESEARCH_IN_PROGRESS],
  [OrderStatus.RESEARCH_IN_PROGRESS]: [OrderStatus.RESEARCH_COMPLETE],
  [OrderStatus.RESEARCH_COMPLETE]: [OrderStatus.READY_FOR_FIELD],
  [OrderStatus.READY_FOR_FIELD]: [],
};

const TRANSITION_LABELS: Record<string, string> = {
  [OrderStatus.NEW]: "Mark as New",
  [OrderStatus.PENDING_REVIEW]: "Under Review",
  [OrderStatus.RESEARCH_QUEUED]: "Send to Research Team",
  [OrderStatus.RESEARCH_IN_PROGRESS]: "Start Research",
  [OrderStatus.RESEARCH_COMPLETE]: "Complete Research",
  [OrderStatus.READY_FOR_FIELD]: "Send to Field",
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between py-2.5 border-b border-border last:border-0 gap-4">
      <span className="text-sm text-muted-foreground shrink-0 min-w-[140px]">{label}</span>
      <span className="text-sm text-foreground text-right font-medium">{value ?? "—"}</span>
    </div>
  );
}

function SectionCard({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center gap-2">
        {icon}
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{title}</h3>
      </div>
      <div className="px-4 py-1">{children}</div>
    </div>
  );
}

function OrderSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-8 w-8 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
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

function MobileActivityPanel({ orderId, currentUserId }: { orderId: string; currentUserId?: string }) {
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
            <EntityChat entityType="order" entityId={orderId} currentUserId={currentUserId} />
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

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params["id"] as string;
  const currentUser = useCurrentUser();

  const [order, setOrder] = useState<Order | null>(null);
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [docsLoading, setDocsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState<string | null>(null);
  const [markingSigned, setMarkingSigned] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [noteValue, setNoteValue] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [savingPaymentTerms, setSavingPaymentTerms] = useState(false);

  const pinSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { joinRoom, on } = useSocket();
  const userRole = getUserRole();
  const isAdmin = ADMIN_ROLES.has(userRole);

  const handlePinPositionChange = useCallback(
    (lat: number, lng: number) => {
      if (!order) return;
      if (pinSaveTimeoutRef.current) {
        clearTimeout(pinSaveTimeoutRef.current);
      }
      pinSaveTimeoutRef.current = setTimeout(async () => {
        try {
          await api.put(`/api/orders/${orderId}`, { pinLatitude: lat, pinLongitude: lng });
          setOrder((prev) => prev ? { ...prev, pinLatitude: lat, pinLongitude: lng } : prev);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Failed to save pin location");
        }
      }, 300);
    },
    [orderId, order],
  );

  const fetchOrder = useCallback(async () => {
    try {
      const res = await api.get<Order>(`/api/orders/${orderId}`);
      setOrder(res.data);
      setNoteValue(res.data.internalNotes ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load order");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  const fetchDocuments = useCallback(async () => {
    setDocsLoading(true);
    try {
      const res = await api.get<UploadedDocument[]>(
        api.buildUrl("/api/files", { order_id: orderId })
      );
      const data = res.data;
      setDocuments(Array.isArray(data) ? data : []);
    } catch (err) {
      setDocuments([]);
      toast.error(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setDocsLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    if (activeTab === "documents") void fetchDocuments();
  }, [activeTab, fetchDocuments]);

  useEffect(() => {
    if (!orderId) return;
    joinRoom(`order:${orderId}`);
    const offStatus = on("order:status_changed", () => void fetchOrder());
    const offResearchNew = on("order:researchField:new", () => void fetchOrder());
    const offResearchUpdated = on("order:researchField:updated", () => void fetchOrder());
    const offResearchDeleted = on("order:researchField:deleted", () => void fetchOrder());
    return () => {
      offStatus();
      offResearchNew();
      offResearchUpdated();
      offResearchDeleted();
    };
  }, [orderId, joinRoom, on, fetchOrder]);

  const handleTransition = async (newStatus: string) => {
    if (!order) return;

    if (order.status === OrderStatus.PENDING_REVIEW && !order.paymentTerms) {
      toast.error("Payment terms must be selected before advancing from Under Review.");
      return;
    }

    // NOTE: This check is not needed
    // if (
    //   order.status === OrderStatus.PENDING_REVIEW &&
    //   newStatus === OrderStatus.RESEARCH_QUEUED &&
    //   !order.proposalSigned
    // ) {
    //   toast.error(
    //     order.quote
    //       ? "The quote proposal must be signed before advancing to research."
    //       : "The order proposal must be signed before advancing to research. Please send the proposal to the client and wait for their signature."
    //   );
    //   return;
    // }

    // NOTE: This check is not needed
    // if (
    //   order.status === OrderStatus.RESEARCH_IN_PROGRESS &&
    //   newStatus === OrderStatus.RESEARCH_COMPLETE
    // ) {
    //   try {
    //     const res = await api.get<{ completeness: { missing: string[]; total: number; uploaded: number } }>(
    //       `/api/orders/${orderId}/documents`
    //     );
    //     const { missing } = res.data.completeness;
    //     if (missing.length > 0) {
    //       toast.error(
    //         `Research cannot be completed until all 7 required document types are uploaded. ${missing.length} still missing — go to the Documents tab to review.`
    //       );
    //       return;
    //     }
    //   } catch {
    //     // Fall through and let the backend validate
    //   }
    // }

    setTransitioning(newStatus);
    try {
      await api.put<Order>(`/api/orders/${orderId}/status`, { status: newStatus });
      await fetchOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Status update failed");
    } finally {
      setTransitioning(null);
    }
  };

  const handleMarkSigned = async () => {
    if (!order) return;
    setMarkingSigned(true);
    try {
      await api.post(`/api/orders/${orderId}/mark-signed`);
      toast.success("Order marked as signed");
      await fetchOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark order as signed");
    } finally {
      setMarkingSigned(false);
    }
  };

  const handleSaveNote = async () => {
    if (!order) return;
    setSavingNote(true);
    try {
      await api.put(`/api/orders/${orderId}`, { internalNotes: noteValue });
      toast.success("Notes saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save notes");
    } finally {
      setSavingNote(false);
    }
  };

  const handlePaymentTermsChange = async (value: string) => {
    if (!order) return;
    setSavingPaymentTerms(true);
    try {
      await api.patch(`/api/orders/${orderId}/payment-terms`, { paymentTerms: value });
      setOrder((prev) => prev ? { ...prev, paymentTerms: value } : prev);
      toast.success("Payment terms saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save payment terms");
    } finally {
      setSavingPaymentTerms(false);
    }
  };

  if (loading) return <div className="p-6"><OrderSkeleton /></div>;

  if (error || !order) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertTriangle className="h-10 w-10 text-destructive" />
        <p className="text-muted-foreground">{error ?? "Order not found"}</p>
        <Link href="/orders">
          <Button variant="outline" size="sm">Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const validTransitions = ORDER_TRANSITIONS[order.status] ?? [];
  const isEditable =
    order.status === OrderStatus.DRAFT ||
    order.status === OrderStatus.NEW ||
    order.status === OrderStatus.PENDING_REVIEW;
  const clientFullName = `${order.client.firstName} ${order.client.lastName}`;
  const propertyFull = [
    order.propertyAddressLine1,
    order.propertyAddressLine2,
    `${order.propertyCity}, ${order.propertyState} ${order.propertyZip}`,
  ]
    .filter(Boolean)
    .join(", ");

  const quote = order.quote;
  const hasQuote = !!quote;
  const quotePayment = quote?.payment;
  const priceBreakdown = quote?.priceBreakdown;

  return (
    <div className="flex gap-0 min-h-[calc(100vh-4rem)]">
      {/* ── Main Content Column ── */}
      <div className="flex-1 min-w-0 space-y-6 pb-10 px-0">
        {/* Back navigation */}
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold text-foreground tracking-tight font-mono">
                  {order.orderNumber}
                </h1>
                <StatusBadge status={order.status} />
                <PaymentIndicator paymentInfo={order.paymentInfo ?? null} />
                {order.isRush && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-destructive bg-destructive/10 px-2 py-0.5 rounded-full uppercase">
                    <Zap className="h-3 w-3" />
                    Rush
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {toLabel(order.surveyType)} Survey · Created {formatDate(order.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isEditable && ORDER_STATUS_ROLES.has(userRole) && <OrderEditModal order={order} onSaved={() => void fetchOrder()} />}
            <SendOrderToClientButton
              order={{
                id: order.id,
                orderNumber: order.orderNumber,
                status: order.status,
                price: order.price,
                quoteId: order.quote?.id,
              }}
              userRole={userRole}
              onSuccess={() => void fetchOrder()}
            />
            {order.status === OrderStatus.PENDING_CONTRACT && ORDER_STATUS_ROLES.has(userRole) && (
              <Button
                size="sm"
                disabled={markingSigned}
                onClick={() => void handleMarkSigned()}
                className="text-xs"
              >
                {markingSigned ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                )}
                Mark as Signed
              </Button>
            )}
            {ORDER_STATUS_ROLES.has(userRole) && validTransitions.map((status) => (
              <Button
                key={status}
                size="sm"
                variant={status === OrderStatus.READY_FOR_FIELD ? "default" : "outline"}
                disabled={transitioning !== null}
                onClick={() => handleTransition(status)}
                className="text-xs"
              >
                {transitioning === status ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 mr-1" />
                )}
                {TRANSITION_LABELS[status] ?? toLabel(status)}
              </Button>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="quote-info">
              {hasQuote ? "Quote & Pricing" : "Pricing & Property Research"}
            </TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          {/* ── Overview Tab ─────────────────────────────────────────────── */}
          <TabsContent value="overview" className="mt-4">
            {/* Linked entities */}
            <div className="flex flex-wrap gap-3 mb-4">
              {quote && (
                <Link
                  href={`/quotes/${quote.id}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Quote</span>
                  <span className="font-mono text-xs font-medium">{quote.quoteNumber}</span>
                  <StatusBadge status={quote.status} className="text-[10px]" />
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </Link>
              )}
              <Link
                href={`/contacts/${order.client.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm hover:bg-muted transition-colors"
              >
                <UserCircle className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Client</span>
                <span className="text-xs font-medium">{clientFullName}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </Link>
              {order.jobs.map((job) => (
                <Link
                  key={job.id}
                  href={`/jobs/${job.id}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Job</span>
                  <span className="font-mono text-xs font-medium">{job.jobNumber}</span>
                  <StatusBadge status={job.status} className="text-[10px]" />
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Client */}
              <SectionCard title="Client" icon={<UserCircle className="h-3.5 w-3.5 text-muted-foreground" />}>
                <InfoRow
                  label="Name"
                  value={
                    <Link
                      href={`/contacts/${order.client.id}`}
                      className="text-primary hover:underline"
                    >
                      {clientFullName}
                    </Link>
                  }
                />
                <InfoRow label="Email" value={order.client.email} />
                {order.client.phone && <InfoRow label="Phone" value={order.client.phone} />}
                {order.client.customerType && (
                  <InfoRow label="Customer Type" value={getLabelByValue(CLIENT_CUSTOMER_TYPE_OPTIONS, order.client.customerType, toLabel(order.client.customerType))} />
                )}
                {order.billingClient && (
                  <InfoRow
                    label="Billing Client"
                    value={`${order.billingClient.firstName} ${order.billingClient.lastName}`}
                  />
                )}
              </SectionCard>

              {/* Property */}
              <SectionCard title="Property" icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}>
                <InfoRow label="Address" value={propertyFull} />
                <InfoRow label="County" value={getLabelByValue(COUNTY_OPTIONS, order.propertyCounty, order.propertyCounty)} />
                <InfoRow label="PIN" value={<span className="font-mono text-xs">{order.pin}</span>} />
                {order.additionalPins.length > 0 && (
                  <InfoRow
                    label="Additional PINs"
                    value={
                      <span className="font-mono text-xs">
                        {order.additionalPins.join(", ")}
                      </span>
                    }
                  />
                )}
                {order.propertyType && <InfoRow label="Property Type" value={getLabelByValue(PROPERTY_TYPE_OPTIONS, order.propertyType, toLabel(order.propertyType))} />}
              </SectionCard>

              {/* Order Details */}
              <SectionCard title="Order Details" icon={<FileText className="h-3.5 w-3.5 text-muted-foreground" />}>
                <InfoRow label="Survey Type" value={getLabelByValue(SURVEY_TYPE_OPTIONS, order.surveyType, toLabel(order.surveyType))} />
                <InfoRow label="Order Type" value={toLabel(order.orderType)} />
                <InfoRow label="Payment Terms" value={getLabelByValue(PAYMENT_TERMS_OPTIONS, order.paymentTerms, toLabel(order.paymentTerms))} />
                <InfoRow label="Price" value={formatCurrency(order.price)} />
                <InfoRow label="Team" value={getLabelByValue(TEAM_OPTIONS, order.team, toLabel(order.team))} />
                <InfoRow label="Priority" value={getLabelByValue(PRIORITY_OPTIONS_ALL, order.priority, toLabel(order.priority))} />
                <InfoRow label="Source" value={toLabel(order.source)} />
                {order.referralSource && (
                  <InfoRow label="Referral" value={order.referralSource} />
                )}
                {order.deliveryPreference && (
                  <InfoRow label="Delivery" value={getLabelByValue(DELIVERY_PREFERENCE_OPTIONS, order.deliveryPreference, toLabel(order.deliveryPreference))} />
                )}
              </SectionCard>

              {/* Dates */}
              <SectionCard title="Dates" icon={<Calendar className="h-3.5 w-3.5 text-muted-foreground" />}>
                <InfoRow label="Drop Dead Date" value={order.dropDeadDate ? formatDate(order.dropDeadDate) : "—"} />
                <InfoRow label="Internal Closing" value={order.internalClosingDate ? formatDate(order.internalClosingDate) : "—"} />
              </SectionCard>

              {/* Onsite Contact */}
              {(order.onsiteContactFirstName ?? order.onsiteContactPhone) && (
                <SectionCard title="Onsite Contact" icon={<Users className="h-3.5 w-3.5 text-muted-foreground" />}>
                  {(order.onsiteContactFirstName ?? order.onsiteContactLastName) && (
                    <InfoRow
                      label="Name"
                      value={[order.onsiteContactFirstName, order.onsiteContactLastName]
                        .filter(Boolean)
                        .join(" ")}
                    />
                  )}
                  {order.onsiteContactPhone && (
                    <InfoRow label="Phone" value={order.onsiteContactPhone} />
                  )}
                  {order.lockedGates && (
                    <InfoRow label="Locked Gates" value={getLabelByValue(LOCKED_GATES_OPTIONS, order.lockedGates, toLabel(order.lockedGates))} />
                  )}
                </SectionCard>
              )}

              {/* Invoices */}
              {order.invoices.length > 0 && (
                <SectionCard title="Invoices" icon={<CreditCard className="h-3.5 w-3.5 text-muted-foreground" />}>
                  {order.invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-medium">{inv.invoiceNumber}</span>
                        <StatusBadge status={inv.status} />
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{formatCurrency(inv.totalAmount)}</p>
                        {inv.balanceDue > 0 && (
                          <p className="text-xs text-destructive">
                            Due: {formatCurrency(inv.balanceDue)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </SectionCard>
              )}
            </div>

            {/* Legal Description */}
            {order.legalDescription && (
              <div className="mt-4">
                <LegalDescriptionCard text={order.legalDescription} />
              </div>
            )}

            {/* Internal Notes */}
            <div className="mt-4 rounded-xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Internal Notes
                  </h3>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={handleSaveNote}
                  disabled={savingNote}
                >
                  {savingNote ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : null}
                  Save
                </Button>
              </div>
              <div className="p-4">
                <textarea
                  className="w-full min-h-[120px] resize-y text-sm bg-transparent text-foreground placeholder:text-muted-foreground border-0 outline-none focus:ring-0 leading-relaxed"
                  placeholder="Add internal notes visible only to team members…"
                  value={noteValue}
                  onChange={(e) => setNoteValue(e.target.value)}
                />
              </div>
            </div>
          </TabsContent>

          {/* ── Quote & Pricing Tab ────────────────────────────────────── */}
          <TabsContent value="quote-info" className="mt-4">
            {quote ? (
              <div className="space-y-4">
                {/* Quote Reference */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Linked Quote: <span className="font-mono">{quote.quoteNumber}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Created {formatDate(quote.createdAt)} · Last updated {formatDate(quote.updatedAt)}
                        </p>
                      </div>
                    </div>
                    <Link href={`/quotes/${quote.id}`}>
                      <Button variant="outline" size="sm" className="text-xs gap-1.5">
                        <ExternalLink className="h-3 w-3" />
                        View Quote
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Pricing Summary */}
                  <SectionCard title="Pricing" icon={<DollarSign className="h-3.5 w-3.5 text-muted-foreground" />}>
                    <InfoRow label="Quote Price" value={formatCurrency(quote.price)} />
                    {quote.basePriceAtCreation && (
                      <InfoRow label="Base Price at Creation" value={formatCurrency(quote.basePriceAtCreation)} />
                    )}
                    {quote.priceOverrideReason && (
                      <InfoRow label="Price Override Reason" value={quote.priceOverrideReason} />
                    )}
                    <InfoRow label="Payment Terms" value={getLabelByValue(PAYMENT_TERMS_OPTIONS, quote.paymentTerms)} />
                    {quote.customerType && (
                      <InfoRow label="Customer Type" value={getLabelByValue(QUOTE_CUSTOMER_TYPE_OPTIONS, quote.customerType, toLabel(quote.customerType))} />
                    )}
                    {quote.estimatedTimeframe && (
                      <InfoRow label="Timeframe" value={quote.estimatedTimeframe} />
                    )}
                    {quote.rushFeeApplied && (
                      <>
                        <InfoRow label="Rush Fee" value={formatCurrency(quote.rushFeeAmount)} />
                        {quote.rushFeeWaived && (
                          <InfoRow label="Rush Fee Waived" value={quote.rushFeeWaivedReason ?? "Yes"} />
                        )}
                      </>
                    )}
                  </SectionCard>

                  {/* Payment Status */}
                  <SectionCard title="Payment" icon={<CreditCard className="h-3.5 w-3.5 text-muted-foreground" />}>
                    {quote.paymentRequired != null && (
                      <InfoRow
                        label="Payment Required"
                        value={
                          <Badge variant={quote.paymentRequired ? "default" : "secondary"} className="text-xs">
                            {quote.paymentRequired ? "Required" : "Not Required"}
                          </Badge>
                        }
                      />
                    )}
                    {quote.paymentRequiredReason && (
                      <InfoRow label="Reason" value={quote.paymentRequiredReason} />
                    )}
                    {quotePayment ? (
                      <>
                        <InfoRow label="Amount Paid" value={formatCurrency(quotePayment.amount)} />
                        {quotePayment.baseAmount != null && (
                          <InfoRow label="Base Amount" value={formatCurrency(quotePayment.baseAmount)} />
                        )}
                        {quotePayment.taxAmount != null && Number(quotePayment.taxAmount) > 0 && (
                          <InfoRow label="Tax" value={formatCurrency(quotePayment.taxAmount)} />
                        )}
                        {quotePayment.processingFee != null && Number(quotePayment.processingFee) > 0 && (
                          <InfoRow label="Processing Fee" value={formatCurrency(quotePayment.processingFee)} />
                        )}
                        <InfoRow
                          label="Method"
                          value={
                            quotePayment.paymentMethod === "credit_card" && quotePayment.cardBrand
                              ? `${toLabel(quotePayment.cardBrand)} ···· ${quotePayment.cardLastFour ?? ""}`
                              : toLabel(quotePayment.paymentMethod)
                          }
                        />
                        {quotePayment.paymentType && (
                          <InfoRow label="Type" value={toLabel(quotePayment.paymentType)} />
                        )}
                        {quotePayment.transactionId && (
                          <InfoRow label="Transaction ID" value={
                            <span className="font-mono text-xs">{quotePayment.transactionId}</span>
                          } />
                        )}
                        <InfoRow label="Paid On" value={formatDate(quotePayment.createdAt)} />
                      </>
                    ) : (
                      <div className="py-4 text-center text-sm text-muted-foreground">
                        No payment recorded on quote
                      </div>
                    )}
                  </SectionCard>

                  {/* Price Breakdown */}
                  {priceBreakdown && (
                    <div className="lg:col-span-2">
                      <SectionCard title="Price Breakdown" icon={<DollarSign className="h-3.5 w-3.5 text-muted-foreground" />}>
                        <InfoRow label="Base Price" value={formatCurrency(priceBreakdown.basePrice)} />
                        {priceBreakdown.lineItems.map((item) => (
                          <InfoRow
                            key={item.key}
                            label={item.label}
                            value={
                              <span className={item.amount >= 0 ? "text-foreground" : "text-green-600"}>
                                {item.amount >= 0 ? "+" : ""}{formatCurrency(item.amount)}
                              </span>
                            }
                          />
                        ))}
                        {priceBreakdown.rushFee > 0 && (
                          <InfoRow label="Rush Fee" value={`+${formatCurrency(priceBreakdown.rushFee)}`} />
                        )}
                        <div className="flex items-start justify-between py-3 gap-4 border-t-2 border-border mt-1">
                          <span className="text-sm font-semibold text-foreground">Total</span>
                          <span className="text-sm font-bold text-foreground">{formatCurrency(priceBreakdown.totalPrice)}</span>
                        </div>
                      </SectionCard>
                    </div>
                  )}

                  {/* Order Payments (deposits, etc.) */}
                  {order.payments && order.payments.length > 0 && (
                    <div className="lg:col-span-2">
                      <SectionCard title="Order Payments" icon={<CreditCard className="h-3.5 w-3.5 text-muted-foreground" />}>
                        {order.payments.map((pmt) => (
                          <div key={pmt.id} className="py-2.5 border-b border-border last:border-0">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {pmt.paymentType ? toLabel(pmt.paymentType) : "Payment"}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {toLabel(pmt.paymentMethod)}
                                  {pmt.cardBrand && pmt.cardLastFour
                                    ? ` · ${toLabel(pmt.cardBrand)} ····${pmt.cardLastFour}`
                                    : ""}
                                </span>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold">{formatCurrency(pmt.amount)}</p>
                                <p className="text-xs text-muted-foreground">{formatDate(pmt.createdAt)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </SectionCard>
                    </div>
                  )}

                  {/* Quote Details */}
                  <SectionCard title="Quote Survey & Property" icon={<FileText className="h-3.5 w-3.5 text-muted-foreground" />}>
                    {quote.surveyType && (
                      <InfoRow label="Survey Type" value={getLabelByValue(SURVEY_TYPE_OPTIONS, quote.surveyType, toLabel(quote.surveyType))} />
                    )}
                    {quote.propertyType && (
                      <InfoRow label="Property Type" value={getLabelByValue(PROPERTY_TYPE_OPTIONS, quote.propertyType, toLabel(quote.propertyType))} />
                    )}
                    {quote.lotSizeAcres && (
                      <InfoRow label="Lot Size" value={`${quote.lotSizeAcres} acres`} />
                    )}
                    {quote.lotShape && <InfoRow label="Lot Shape" value={toLabel(quote.lotShape)} />}
                    {quote.drivewayType && <InfoRow label="Driveway" value={toLabel(quote.drivewayType)} />}
                    {quote.waterFeatures && <InfoRow label="Water Features" value={toLabel(quote.waterFeatures)} />}
                    {quote.vegetationDensity && <InfoRow label="Vegetation" value={toLabel(quote.vegetationDensity)} />}
                    {quote.subdivisionStatus && <InfoRow label="Subdivision" value={toLabel(quote.subdivisionStatus)} />}
                    {quote.structuresOnProperty && quote.structuresOnProperty.length > 0 && (
                      <InfoRow label="Structures" value={quote.structuresOnProperty.map(toLabel).join(", ")} />
                    )}
                    {quote.structuresOther && <InfoRow label="Structures (Other)" value={quote.structuresOther} />}
                    {quote.accessIssues && <InfoRow label="Access Issues" value={quote.accessIssues} />}
                  </SectionCard>

                  {/* Quote Billing */}
                  <SectionCard title="Billing Address" icon={<MapPin className="h-3.5 w-3.5 text-muted-foreground" />}>
                    {quote.billingAddressSameAsService ? (
                      <div className="py-4 text-center text-sm text-muted-foreground">
                        Same as service address
                      </div>
                    ) : (
                      <>
                        {quote.billingAddressLine1 && <InfoRow label="Address" value={quote.billingAddressLine1} />}
                        {quote.billingAddressLine2 && <InfoRow label="Address 2" value={quote.billingAddressLine2} />}
                        {quote.billingCity && <InfoRow label="City" value={quote.billingCity} />}
                        {quote.billingState && <InfoRow label="State" value={quote.billingState} />}
                        {quote.billingZip && <InfoRow label="ZIP" value={quote.billingZip} />}
                      </>
                    )}
                  </SectionCard>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
                  <DollarSign className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="font-medium text-foreground mb-1">Standalone Pricing & Property Research</p>
                  {isEditable ? (
                    <p>Use the tools below to research property details and calculate pricing for this order.</p>
                  ) : (
                    <p className="text-amber-600 dark:text-amber-400">Pricing and research editing is only available when the order is <strong>Under Review</strong>.</p>
                  )}
                </div>
                <RushFeeIndicator
                  entityType="order"
                  entityId={order.id}
                  closingDate={order.closingDate}
                  rushFeeApplied={order.isRush}
                  rushFeeAmount={order.rushFeeAmount != null ? Number(order.rushFeeAmount) : null}
                  rushFeeWaived={order.rushFeeWaived ?? false}
                  rushFeeWaivedReason={order.rushFeeWaivedReason}
                  priceBreakdown={order.priceBreakdown}
                  onUpdated={() => void fetchOrder()}
                  readOnly={!isEditable}
                />
                <PropertyResearchSection
                  entityType="order"
                  entityId={order.id}
                  status={order.status}
                  currentPrice={order.price}
                  priority={order.priority}
                  rushFeeApplied={order.isRush}
                  initialData={{
                    lotSizeAcres: order.lotSizeAcres != null ? Number(order.lotSizeAcres) : null,
                    lotShape: order.lotShape,
                    drivewayType: order.drivewayType,
                    waterFeatures: order.waterFeatures,
                    vegetationDensity: order.vegetationDensity,
                    subdivisionStatus: order.subdivisionStatus,
                    structuresOnProperty: order.structuresOnProperty ?? [],
                    structuresOther: order.structuresOther,
                    accessIssues: order.accessIssues,
                  }}
                  county={order.propertyCounty ?? undefined}
                  savedBreakdown={order.priceBreakdown ?? undefined}
                  onSaved={() => void fetchOrder()}
                  locked={!isEditable}
                />

                {/* Payment Terms */}
                <div className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center gap-2">
                    <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Payment Terms</h3>
                    {savingPaymentTerms && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground ml-auto" />}
                  </div>
                  <div className="px-4 py-4">
                    {isEditable ? (
                      <div className="space-y-1.5">
                        <Select
                          value={order.paymentTerms ?? ""}
                          onValueChange={(v) => void handlePaymentTermsChange(v)}
                          disabled={savingPaymentTerms}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select payment terms…" />
                          </SelectTrigger>
                          <SelectContent>
                            {PAYMENT_TERMS_OPTIONS.map((opt) => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {!order.paymentTerms && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Payment terms are required before advancing to Research.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-foreground font-medium">
                        {order.paymentTerms
                          ? getLabelByValue(PAYMENT_TERMS_OPTIONS, order.paymentTerms, toLabel(order.paymentTerms))
                          : <span className="text-muted-foreground">—</span>}
                      </p>
                    )}
                  </div>
                </div>

                {order.propertyAddressLine1 && (
                  <div className="border border-border rounded-lg p-5 bg-card">
                    <div className="flex items-center gap-2 mb-3">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <h2 className="font-semibold text-foreground">Property Map</h2>
                    </div>
                    <Separator className="mb-4" />
                    <PropertyMapWrapper
                      address={propertyFull}
                      initialPosition={
                        order.pinLatitude != null && order.pinLongitude != null
                          ? { lat: Number(order.pinLatitude), lng: Number(order.pinLongitude) }
                          : null
                      }
                      onPositionChange={handlePinPositionChange}
                    />
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          {/* ── Payments Tab ──────────────────────────────────────────── */}
          <TabsContent value="payments" className="mt-4">
            <OrderPaymentSection orderId={orderId} />
          </TabsContent>

          {/* ── Documents Tab ─────────────────────────────────────────── */}
          <TabsContent value="documents" className="mt-4 space-y-4">
            {order.status !== OrderStatus.RESEARCH_IN_PROGRESS && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 px-4 py-3">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  {order.status === OrderStatus.RESEARCH_QUEUED
                    ? "Document uploads and field editing are locked. Click \"Start Research\" to begin working on this order."
                    : "Document uploads and field editing are only available when the order status is Research In Progress."}
                </p>
              </div>
            )}
            {/* Research Documents */}
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold text-foreground text-sm">Research Documents</h3>
              </div>
              <ResearchDocumentsTab
                orderId={orderId}
                orderStatus={order.status}
                userRole={userRole}
                onStatusChange={() => void fetchOrder()}
              />
            </div>

            {/* Research Custom Fields */}
            {order.researchFields !== undefined && (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground text-sm">Research Fields</h3>
                </div>
                <ResearchFieldsSection
                  orderId={orderId}
                  fields={order.researchFields ?? []}
                  canEdit={ORDER_STATUS_ROLES.has(userRole) && order.status === OrderStatus.RESEARCH_IN_PROGRESS}
                  onFieldsChanged={() => void fetchOrder()}
                />
              </div>
            )}

            {/* General Documents */}
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <h3 className="font-semibold text-foreground text-sm">General Documents</h3>
              </div>
              {docsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 rounded-lg" />
                  ))}
                </div>
              ) : (
                <DocumentUpload
                  entityType="order"
                  entityId={orderId}
                  existingDocuments={documents}
                  onDocumentAdded={(doc) => setDocuments((prev) => [doc, ...prev])}
                  onDocumentDeleted={(id) =>
                    setDocuments((prev) => prev.filter((d) => d.id !== id))
                  }
                  documentType="general"
                  disabled={order.status !== OrderStatus.RESEARCH_IN_PROGRESS}
                />
              )}
            </div>
          </TabsContent>

          {/* ── History Tab ────────────────────────────────────────────── */}
          <TabsContent value="history" className="mt-4">
            <div className="rounded-xl border border-border bg-card p-5 max-h-[600px] overflow-y-auto">
              <OrderHistoryTab orderId={orderId} />
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* ── Chat Sidebar (Desktop) ── */}
      <div className="hidden xl:flex flex-col w-[380px] shrink-0 border-l border-border sticky top-0 self-start h-[calc(100vh-4rem)] ml-6">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold text-foreground text-sm">Team Chat</h2>
        </div>
        <div className="flex-1 min-h-0 overflow-hidden">
          <EntityChat entityType="order" entityId={orderId} currentUserId={currentUser?.userId} />
        </div>
      </div>

      {/* Mobile activity panel */}
      <MobileActivityPanel orderId={orderId} currentUserId={currentUser?.userId} />
    </div>
  );
}
