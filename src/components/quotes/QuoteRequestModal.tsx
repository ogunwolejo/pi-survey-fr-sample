"use client";

import { useState } from "react";
import { z } from "zod";
import { Loader2, FileText, CheckCircle2, Plus, X } from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import {
  US_STATES,
  SURVEY_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  COUNTY_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
} from "@/src/components/shared/form-constants";
import { PriorityRadioGroup } from "@/src/components/shared/PriorityRadioGroup";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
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
import { Checkbox } from "@/src/components/ui/checkbox";
import {
  AddressAutocomplete,
  type ParsedAddress,
} from "@/src/components/shared/AddressAutocomplete";

// ── Zod schema ────────────────────────────────────────────────────────────────

const quoteRequestSchema = z.object({
  // Contact
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(7, "Enter a valid phone number"),
  company: z.string().optional(),
  customerType: z.string().min(1, "Customer type is required"),

  // Property
  propertyAddressLine1: z.string().min(5, "Street address is required"),
  propertyAddressLine2: z.string().optional(),
  propertyCity: z.string().min(2, "City is required"),
  propertyState: z.string().length(2, "Select a state"),
  propertyZip: z.string().min(5, "Enter a valid ZIP code"),
  propertyCounty: z.string().min(1, "County is required"),
  pin: z.string().min(1, "Parcel ID / PIN is required"),
  additionalPins: z.array(z.string()).optional(),
  propertyType: z
    .enum(["sfr", "sfr_townhome", "apartment", "commercial", "vacant_land", "farm", "other"])
    .optional(),
  legalDescription: z.string().optional(),

  // Survey
  surveyType: z.enum(
    ["boundary", "alta", "condominium", "topography", "other"],
    { required_error: "Select a survey type" }
  ),
  priority: z.enum(["normal", "high"]).default("normal"),
  closingDate: z.string().optional(),
  requestedDate: z.string().optional(),
  deliveryPreference: z.enum(["pdf_only", "pdf_usps", "pdf_fedex"]).optional(),

  // On-site
  onsiteContactFirstName: z.string().optional(),
  onsiteContactLastName: z.string().optional(),
  onsiteContactPhone: z.string().optional(),
  lockedGates: z.enum(["yes", "no", "na"]).optional(),

  // Portal-only fields
  price: z.string().optional(),
  paymentTerms: z.enum(["pre_pay", "fifty_fifty", "full_with_discount", "post_closing"]).optional(),
  team: z.enum(["residential", "public"]).optional(),
  referralSource: z.string().optional(),
  referralSourceOther: z.string().optional(),
  internalNotes: z.string().optional(),

  // Billing
  billingAddressSameAsService: z.boolean().default(true),
  billingAddressLine1: z.string().optional(),
  billingAddressLine2: z.string().optional(),
  billingCity: z.string().optional(),
  billingState: z.string().optional(),
  billingZip: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!data.billingAddressSameAsService) {
    if (!data.billingAddressLine1 || data.billingAddressLine1.length < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Billing address is required", path: ["billingAddressLine1"] });
    }
    if (!data.billingCity || data.billingCity.length < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Billing city is required", path: ["billingCity"] });
    }
    if (!data.billingState || data.billingState.length !== 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Select a billing state", path: ["billingState"] });
    }
    if (!data.billingZip || data.billingZip.length < 5) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid billing ZIP code", path: ["billingZip"] });
    }
  }
});

type QuoteRequestFormData = z.infer<typeof quoteRequestSchema>;

interface QuoteRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const EMPTY: Partial<QuoteRequestFormData> = {};

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
      {children}
    </h3>
  );
}

export function QuoteRequestModal({ open, onOpenChange, onSuccess }: QuoteRequestModalProps) {
  const [form, setForm] = useState<Partial<QuoteRequestFormData>>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0] ?? "";

  function patch(updates: Partial<QuoteRequestFormData>) {
    setForm((prev) => ({ ...prev, ...updates }));
  }

  function handleClose(val: boolean) {
    if (!val) {
      setForm(EMPTY);
      setErrors({});
      setSubmitError(null);
      setReferenceNumber(null);
    }
    onOpenChange(val);
  }

  function addPin() {
    patch({ additionalPins: [...(form.additionalPins ?? []), ""] });
  }

  function updatePin(index: number, value: string) {
    const pins = [...(form.additionalPins ?? [])];
    pins[index] = value;
    patch({ additionalPins: pins });
  }

  function removePin(index: number) {
    const pins = [...(form.additionalPins ?? [])];
    pins.splice(index, 1);
    patch({ additionalPins: pins });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const result = quoteRequestSchema.safeParse(form);
    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (key !== undefined) newErrors[String(key)] = issue.message;
      });
      setErrors(newErrors);
      const firstError = document.querySelector("[data-slot='dialog-content'] [data-error]");
      firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setErrors({});
    setLoading(true);
    setSubmitError(null);

    const d = result.data;
    const referralSource =
      d.referralSource === "Other" ? (d.referralSourceOther ?? "Other") : d.referralSource;

    try {
      const res = await api.post<{ data?: { quoteNumber?: string; id: string } }>(
        "/api/quote-requests",
        {
          // Contact
          firstName: d.firstName,
          lastName: d.lastName,
          email: d.email,
          phone: d.phone,
          company: d.company,
          customerType: d.customerType,

          // Property
          propertyAddressLine1: d.propertyAddressLine1,
          propertyAddressLine2: d.propertyAddressLine2,
          propertyCity: d.propertyCity,
          propertyState: d.propertyState,
          propertyZip: d.propertyZip,
          propertyCounty: d.propertyCounty,
          pin: d.pin,
          additionalPins: (d.additionalPins ?? []).filter(Boolean),
          propertyType: d.propertyType,
          legalDescription: d.legalDescription,

          // Survey
          surveyType: d.surveyType,
          priority: d.priority,
          closingDate: d.closingDate,
          requestedDate: d.requestedDate,
          deliveryPreference: d.deliveryPreference,

          // On-site
          onsiteContactFirstName: d.onsiteContactFirstName,
          onsiteContactLastName: d.onsiteContactLastName,
          onsiteContactPhone: d.onsiteContactPhone,
          lockedGates: d.lockedGates,

          // Portal-specific
          paymentTerms: d.paymentTerms,
          team: d.team ?? "residential",
          referralSource,

          // Billing
          billingAddressSameAsService: d.billingAddressSameAsService,
          ...(d.billingAddressSameAsService
            ? {}
            : {
                billingAddressLine1: d.billingAddressLine1,
                billingAddressLine2: d.billingAddressLine2,
                billingCity: d.billingCity,
                billingState: d.billingState,
                billingZip: d.billingZip,
              }),
        },
      );

      const ref =
        (res as { data?: { quoteNumber?: string; id?: string } }).data?.quoteNumber ??
        (res as { data?: { id?: string } }).data?.id ??
        "—";
      setReferenceNumber(ref);
      onSuccess?.();
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : "Submission failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl p-0" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="px-6 pt-6">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            New Quote Request
          </DialogTitle>
        </DialogHeader>

        {referenceNumber ? (
          <div className="py-8 text-center space-y-3 px-6">
            <div className="flex justify-center">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Quote Request Submitted!</p>
              <p className="text-sm text-muted-foreground mt-1">
                Reference number:{" "}
                <strong className="font-mono text-primary">{referenceNumber}</strong>
              </p>
            </div>
            <button
              onClick={() => handleClose(false)}
              className="mt-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Done
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="max-h-[80vh] overflow-y-auto px-6 pb-6"
          >
            <div className="space-y-6">

              {/* ── Contact ─────────────────────────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>Contact Information</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="First Name *" error={errors["firstName"]}>
                    <Input
                      value={form.firstName ?? ""}
                      onChange={(e) => patch({ firstName: e.target.value })}
                      placeholder="Jane"
                      data-error={errors["firstName"] ? "true" : undefined}
                    />
                  </FormField>
                  <FormField label="Last Name *" error={errors["lastName"]}>
                    <Input
                      value={form.lastName ?? ""}
                      onChange={(e) => patch({ lastName: e.target.value })}
                      placeholder="Smith"
                    />
                  </FormField>
                  <FormField label="Email *" error={errors["email"]}>
                    <Input
                      type="email"
                      value={form.email ?? ""}
                      onChange={(e) => patch({ email: e.target.value })}
                      placeholder="jane@example.com"
                    />
                  </FormField>
                  <FormField label="Phone *" error={errors["phone"]}>
                    <Input
                      type="tel"
                      value={form.phone ?? ""}
                      onChange={(e) => patch({ phone: e.target.value })}
                      placeholder="(555) 000-0000"
                    />
                  </FormField>
                  <FormField label="Company" error={errors["company"]}>
                    <Input
                      value={form.company ?? ""}
                      onChange={(e) => patch({ company: e.target.value })}
                      placeholder="Optional"
                    />
                  </FormField>
                </div>
              </div>

              {/* ── Property ────────────────────────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>Property Details</SectionHeading>
                <FormField label="Street Address *" error={errors["propertyAddressLine1"]}>
                  <AddressAutocomplete
                    value={form.propertyAddressLine1 ?? ""}
                    onChange={(e) => patch({ propertyAddressLine1: e.target.value })}
                    onPlaceSelect={(addr: ParsedAddress) => {
                      patch({
                        propertyAddressLine1: addr.street,
                        propertyCity: addr.city,
                        propertyState: addr.state,
                        propertyZip: addr.zip,
                        propertyCounty: addr.county ?? form.propertyCounty,
                      });
                    }}
                    placeholder="Start typing an address…"
                    data-error={errors["propertyAddressLine1"] ? "true" : undefined}
                  />
                </FormField>
                <FormField label="Address Line 2" error={errors["propertyAddressLine2"]}>
                  <Input
                    value={form.propertyAddressLine2 ?? ""}
                    onChange={(e) => patch({ propertyAddressLine2: e.target.value })}
                    placeholder="Unit, Suite, etc. (optional)"
                  />
                </FormField>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="City *" error={errors["propertyCity"]}>
                    <Input
                      value={form.propertyCity ?? ""}
                      onChange={(e) => patch({ propertyCity: e.target.value })}
                      placeholder="Dallas"
                    />
                  </FormField>
                  <FormField label="State *" error={errors["propertyState"]}>
                    <Select
                      value={form.propertyState ?? ""}
                      onValueChange={(v) => patch({ propertyState: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select state" />
                      </SelectTrigger>
                      <SelectContent>
                        {US_STATES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="ZIP Code *" error={errors["propertyZip"]}>
                    <Input
                      value={form.propertyZip ?? ""}
                      onChange={(e) => patch({ propertyZip: e.target.value })}
                      placeholder="75201"
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="County *" error={errors["propertyCounty"]}>
                    <Select
                      value={form.propertyCounty ?? ""}
                      onValueChange={(v) => patch({ propertyCounty: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select county" />
                      </SelectTrigger>
                      <SelectContent>
                        {COUNTY_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Customer Type *" error={errors["customerType"]}>
                    <Select
                      value={form.customerType ?? ""}
                      onValueChange={(v) => patch({ customerType: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer type" />
                      </SelectTrigger>
                      <SelectContent>
                        {QUOTE_CUSTOMER_TYPE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
                <FormField label="Property Type" error={errors["propertyType"]}>
                  <Select
                    value={form.propertyType ?? ""}
                    onValueChange={(v) => patch({ propertyType: v as QuoteRequestFormData["propertyType"] })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>

                <FormField label="Primary PIN / Parcel ID *" error={errors["pin"]}>
                  <Input
                    value={form.pin ?? ""}
                    onChange={(e) => patch({ pin: e.target.value })}
                    placeholder="e.g. 00-1234-5678-0000"
                    data-error={errors["pin"] ? "true" : undefined}
                  />
                </FormField>

                {/* Additional PINs */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Additional PINs</Label>
                  {(form.additionalPins ?? []).map((pin, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        value={pin}
                        onChange={(e) => updatePin(i, e.target.value)}
                        placeholder={`Additional PIN ${i + 1}`}
                        className="flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => removePin(i)}
                        className="p-2 text-muted-foreground hover:text-destructive transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                        aria-label="Remove PIN"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addPin}
                    className="flex items-center gap-1.5 text-sm text-primary font-medium hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                  >
                    <Plus className="h-4 w-4" />
                    Add another PIN
                  </button>
                </div>

                <FormField label="Legal Description" error={errors["legalDescription"]}>
                  <Textarea
                    value={form.legalDescription ?? ""}
                    onChange={(e) => patch({ legalDescription: e.target.value })}
                    placeholder="Legal property description (optional)"
                    rows={2}
                  />
                </FormField>
              </div>

              {/* ── Survey requirements ──────────────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>Survey Requirements</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Survey Type *" error={errors["surveyType"]}>
                    <Select
                      value={form.surveyType ?? ""}
                      onValueChange={(v) => patch({ surveyType: v as QuoteRequestFormData["surveyType"] })}
                    >
                      <SelectTrigger data-error={errors["surveyType"] ? "true" : undefined}>
                        <SelectValue placeholder="Select survey type" />
                      </SelectTrigger>
                      <SelectContent>
                        {SURVEY_TYPE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Priority" error={errors["priority"]}>
                    <PriorityRadioGroup
                      value={form.priority}
                      onChange={(v) => patch({ priority: v })}
                    />
                  </FormField>
                  <FormField label="Closing Date" error={errors["closingDate"]}>
                    <Input
                      type="date"
                      value={form.closingDate ?? ""}
                      onChange={(e) => patch({ closingDate: e.target.value })}
                      min={today}
                    />
                  </FormField>
                  <FormField label="Requested Survey Date" error={errors["requestedDate"]}>
                    <Input
                      type="date"
                      value={form.requestedDate ?? ""}
                      onChange={(e) => patch({ requestedDate: e.target.value })}
                      min={today}
                    />
                  </FormField>
                </div>
                <FormField label="Delivery Preference" error={errors["deliveryPreference"]}>
                  <Select
                    value={form.deliveryPreference ?? ""}
                    onValueChange={(v) => patch({ deliveryPreference: v as QuoteRequestFormData["deliveryPreference"] })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select delivery method (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_PREFERENCE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              {/* ── On-site contact ──────────────────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>On-site Contact & Access</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="On-site First Name" error={errors["onsiteContactFirstName"]}>
                    <Input
                      value={form.onsiteContactFirstName ?? ""}
                      onChange={(e) => patch({ onsiteContactFirstName: e.target.value })}
                      placeholder="Optional"
                    />
                  </FormField>
                  <FormField label="On-site Last Name" error={errors["onsiteContactLastName"]}>
                    <Input
                      value={form.onsiteContactLastName ?? ""}
                      onChange={(e) => patch({ onsiteContactLastName: e.target.value })}
                      placeholder="Optional"
                    />
                  </FormField>
                  <FormField label="On-site Phone" error={errors["onsiteContactPhone"]}>
                    <Input
                      type="tel"
                      value={form.onsiteContactPhone ?? ""}
                      onChange={(e) => patch({ onsiteContactPhone: e.target.value })}
                      placeholder="(555) 000-0000"
                    />
                  </FormField>
                  <FormField label="Locked Gates?" error={errors["lockedGates"]}>
                    <Select
                      value={form.lockedGates ?? ""}
                      onValueChange={(v) => patch({ lockedGates: v as QuoteRequestFormData["lockedGates"] })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        {LOCKED_GATES_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
              </div>

              {/* ── Pricing & terms (portal-only) ────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>Pricing & Terms</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Quote Price ($)" error={errors["price"]}>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price ?? ""}
                      onChange={(e) => patch({ price: e.target.value })}
                      placeholder="e.g. 1500.00"
                    />
                  </FormField>
                  <FormField label="Payment Terms" error={errors["paymentTerms"]}>
                    <Select
                      value={form.paymentTerms ?? ""}
                      onValueChange={(v) => patch({ paymentTerms: v as QuoteRequestFormData["paymentTerms"] })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select terms (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_TERMS_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Team" error={errors["team"]}>
                    <Select
                      value={form.team ?? ""}
                      onValueChange={(v) => patch({ team: v as QuoteRequestFormData["team"] })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Residential (default)" />
                      </SelectTrigger>
                      <SelectContent>
                        {TEAM_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Referral Source" error={errors["referralSource"]}>
                    <Select
                      value={form.referralSource ?? ""}
                      onValueChange={(v) =>
                        patch({
                          referralSource: v,
                          referralSourceOther: v !== "Other" ? undefined : form.referralSourceOther,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        {REFERRAL_SOURCE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
                {form.referralSource === "Other" && (
                  <FormField label="Please specify" error={errors["referralSourceOther"]}>
                    <Input
                      value={form.referralSourceOther ?? ""}
                      onChange={(e) => patch({ referralSourceOther: e.target.value })}
                      placeholder="Tell us how they found us"
                    />
                  </FormField>
                )}
              </div>

              {/* ── Internal notes (portal-only) ─────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>Internal Notes</SectionHeading>
                <FormField label="Internal Notes" error={errors["internalNotes"]}>
                  <Textarea
                    value={form.internalNotes ?? ""}
                    onChange={(e) => patch({ internalNotes: e.target.value })}
                    placeholder="Notes visible only to Pi Surveying staff…"
                    rows={3}
                  />
                </FormField>
              </div>

              {/* ── Billing address ──────────────────────────────────── */}
              <div className="space-y-4">
                <SectionHeading>Billing Address</SectionHeading>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="billingAddressSameAsService"
                    checked={form.billingAddressSameAsService !== false}
                    onCheckedChange={(checked) => {
                      const isSame = checked === true;
                      patch({
                        billingAddressSameAsService: isSame,
                        ...(isSame
                          ? {
                              billingAddressLine1: undefined,
                              billingAddressLine2: undefined,
                              billingCity: undefined,
                              billingState: undefined,
                              billingZip: undefined,
                            }
                          : {}),
                      });
                    }}
                  />
                  <Label htmlFor="billingAddressSameAsService" className="text-sm font-medium cursor-pointer">
                    Billing address is the same as service address
                  </Label>
                </div>
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    form.billingAddressSameAsService === false ? "max-h-[500px]" : "max-h-0"
                  }`}
                >
                  <div className="space-y-4 pt-2">
                    <FormField label="Billing Address Line 1 *" error={errors["billingAddressLine1"]}>
                      <AddressAutocomplete
                        value={form.billingAddressLine1 ?? ""}
                        onChange={(e) => patch({ billingAddressLine1: e.target.value })}
                        onPlaceSelect={(addr: ParsedAddress) => {
                          patch({
                            billingAddressLine1: addr.street,
                            billingCity: addr.city,
                            billingState: addr.state,
                            billingZip: addr.zip,
                          });
                        }}
                        placeholder="Start typing an address…"
                      />
                    </FormField>
                    <FormField label="Billing Address Line 2" error={errors["billingAddressLine2"]}>
                      <Input
                        value={form.billingAddressLine2 ?? ""}
                        onChange={(e) => patch({ billingAddressLine2: e.target.value })}
                        placeholder="Unit, Suite, etc. (optional)"
                      />
                    </FormField>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <FormField label="City *" error={errors["billingCity"]}>
                        <Input
                          value={form.billingCity ?? ""}
                          onChange={(e) => patch({ billingCity: e.target.value })}
                          placeholder="Chicago"
                        />
                      </FormField>
                      <FormField label="State *" error={errors["billingState"]}>
                        <Select
                          value={form.billingState ?? ""}
                          onValueChange={(v) => patch({ billingState: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                          <SelectContent>
                            {US_STATES.map((s) => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormField>
                      <FormField label="ZIP Code *" error={errors["billingZip"]}>
                        <Input
                          value={form.billingZip ?? ""}
                          onChange={(e) => patch({ billingZip: e.target.value })}
                          placeholder="60601"
                        />
                      </FormField>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {submitError && (
              <div className="mt-4 text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                {submitError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-5 mt-5 border-t border-border">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loading ? "Submitting…" : "Submit Request"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
