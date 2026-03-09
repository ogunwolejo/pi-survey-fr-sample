"use client";

import { useState } from "react";
import { z } from "zod";
import { Loader2, ClipboardList, CheckCircle2 } from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import {
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  US_STATES,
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
import { Checkbox } from "@/src/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  AddressAutocomplete,
  type ParsedAddress,
} from "@/src/components/shared/AddressAutocomplete";

const orderSchema = z.object({
  clientFirstName: z.string().min(1, "First name is required"),
  clientLastName: z.string().min(1, "Last name is required"),
  clientEmail: z.string().email("Enter a valid email address"),
  clientPhone: z.string().min(10, "Enter a valid phone number"),
  company: z.string().optional(),
  customerType: z.string().optional(),
  propertyAddressLine1: z.string().min(5, "Street address is required"),
  propertyAddressLine2: z.string().optional(),
  propertyCity: z.string().min(2, "City is required"),
  propertyState: z.string().length(2, "Select a state"),
  propertyZip: z.string().regex(/^\d{5}(-\d{4})?$/, "Enter a valid ZIP code"),
  propertyCounty: z.string().min(1, "County is required"),
  pin: z.string().min(1, "PIN is required"),
  additionalPins: z.string().optional(),
  propertyType: z.string().optional(),
  surveyType: z.string().min(1, "Select a survey type"),
  closingDate: z.string().optional(),
  requestedDate: z.string().optional(),
  onsiteContactFirstName: z.string().optional(),
  onsiteContactLastName: z.string().optional(),
  onsiteContactPhone: z.string().optional(),
  lockedGates: z.string().optional(),
  deliveryPreference: z.string().optional(),
  legalDescription: z.string().optional(),
  priority: z.enum(["normal", "high"]).default("normal"),
  team: z.string().min(1, "Select a team"),
  paymentTerms: z.string().optional(),
  referralSource: z.string().optional(),
  billingAddressSameAsService: z.boolean().default(true),
  billingAddressLine1: z.string().optional(),
  billingCity: z.string().optional(),
  billingState: z.string().optional(),
  billingZip: z.string().optional(),
  internalNotes: z.string().optional(),
});

type OrderFormData = z.infer<typeof orderSchema>;

interface NewOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const EMPTY: Partial<OrderFormData> = {
  priority: "normal",
  team: "residential",
  billingAddressSameAsService: true,
};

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

export function NewOrderModal({ open, onOpenChange, onSuccess }: NewOrderModalProps) {
  const [form, setForm] = useState<Partial<OrderFormData>>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  function patch(updates: Partial<OrderFormData>) {
    setForm((prev) => ({ ...prev, ...updates }));
  }

  function handleClose(val: boolean) {
    if (!val) {
      setForm(EMPTY);
      setErrors({});
      setSubmitError(null);
      setOrderNumber(null);
    }
    onOpenChange(val);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const result = orderSchema.safeParse(form);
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

    try {
      const d = result.data;
      const res = await api.post<{ orderNumber: string; id: string }>(
        "/api/orders",
        {
          clientFirstName: d.clientFirstName,
          clientLastName: d.clientLastName,
          clientEmail: d.clientEmail,
          clientPhone: d.clientPhone,
          propertyAddressLine1: d.propertyAddressLine1,
          propertyAddressLine2: d.propertyAddressLine2 || undefined,
          propertyCity: d.propertyCity,
          propertyState: d.propertyState,
          propertyZip: d.propertyZip,
          propertyCounty: d.propertyCounty,
          pin: d.pin,
          additionalPins: d.additionalPins
            ? d.additionalPins.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
          propertyType: d.propertyType || undefined,
          surveyType: d.surveyType,
          closingDate: d.closingDate || undefined,
          requestedDate: d.requestedDate || undefined,
          onsiteContactFirstName: d.onsiteContactFirstName || undefined,
          onsiteContactLastName: d.onsiteContactLastName || undefined,
          onsiteContactPhone: d.onsiteContactPhone || undefined,
          lockedGates: d.lockedGates || undefined,
          deliveryPreference: d.deliveryPreference || undefined,
          legalDescription: d.legalDescription || undefined,
          source: "internal",
          priority: d.priority,
          team: d.team,
          paymentTerms: d.paymentTerms || undefined,
          referralSource: d.referralSource || undefined,
          internalNotes: d.internalNotes || undefined,
        },
      );
      setOrderNumber(res.data.orderNumber ?? res.data.id ?? "Created");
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
      <DialogContent className="sm:max-w-3xl p-0" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="px-6 pt-6">
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" />
            New Order
          </DialogTitle>
        </DialogHeader>

        {orderNumber ? (
          <div className="py-8 text-center space-y-3 px-6">
            <div className="flex justify-center">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <div>
              <p className="font-semibold text-foreground">Order Created!</p>
              <p className="text-sm text-muted-foreground mt-1">
                Order number: <strong className="font-mono text-primary">{orderNumber}</strong>
              </p>
            </div>
            <button
              onClick={() => handleClose(false)}
              className="mt-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="max-h-[80vh] overflow-y-auto px-6 pb-6">
            <div className="space-y-6">
              {/* Contact Info */}
              <div className="space-y-4">
                <SectionHeading>Contact Information</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="First Name *" error={errors["clientFirstName"]}>
                    <Input
                      value={form.clientFirstName ?? ""}
                      onChange={(e) => patch({ clientFirstName: e.target.value })}
                      placeholder="Jane"
                      data-error={errors["clientFirstName"] ? "true" : undefined}
                    />
                  </FormField>
                  <FormField label="Last Name *" error={errors["clientLastName"]}>
                    <Input
                      value={form.clientLastName ?? ""}
                      onChange={(e) => patch({ clientLastName: e.target.value })}
                      placeholder="Smith"
                      data-error={errors["clientLastName"] ? "true" : undefined}
                    />
                  </FormField>
                  <FormField label="Email *" error={errors["clientEmail"]}>
                    <Input
                      type="email"
                      value={form.clientEmail ?? ""}
                      onChange={(e) => patch({ clientEmail: e.target.value })}
                      placeholder="jane@example.com"
                    />
                  </FormField>
                  <FormField label="Phone *" error={errors["clientPhone"]}>
                    <Input
                      type="tel"
                      value={form.clientPhone ?? ""}
                      onChange={(e) => patch({ clientPhone: e.target.value })}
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
                  <FormField label="Customer Type" error={errors["customerType"]}>
                    <Select
                      value={form.customerType ?? ""}
                      onValueChange={(v) => patch({ customerType: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {CUSTOMER_TYPE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
              </div>

              {/* Property Location */}
              <div className="space-y-4">
                <SectionHeading>Property Location</SectionHeading>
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
                    placeholder="Apt, Suite, etc."
                  />
                </FormField>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="City *" error={errors["propertyCity"]}>
                    <Input
                      value={form.propertyCity ?? ""}
                      onChange={(e) => patch({ propertyCity: e.target.value })}
                    />
                  </FormField>
                  <FormField label="State *" error={errors["propertyState"]}>
                    <Select
                      value={form.propertyState ?? ""}
                      onValueChange={(v) => patch({ propertyState: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="State" />
                      </SelectTrigger>
                      <SelectContent>
                        {US_STATES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="ZIP *" error={errors["propertyZip"]}>
                    <Input
                      value={form.propertyZip ?? ""}
                      onChange={(e) => patch({ propertyZip: e.target.value })}
                      placeholder="60601"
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
                  <FormField label="PIN (Parcel ID) *" error={errors["pin"]}>
                    <Input
                      value={form.pin ?? ""}
                      onChange={(e) => patch({ pin: e.target.value })}
                      placeholder="XX-XX-XXX-XXX-XXXX"
                    />
                  </FormField>
                </div>
                <FormField label="Additional PINs" error={errors["additionalPins"]}>
                  <Input
                    value={form.additionalPins ?? ""}
                    onChange={(e) => patch({ additionalPins: e.target.value })}
                    placeholder="Comma-separated additional PINs"
                  />
                </FormField>
                <FormField label="Property Type" error={errors["propertyType"]}>
                  <Select
                    value={form.propertyType ?? ""}
                    onValueChange={(v) => patch({ propertyType: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROPERTY_TYPE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              {/* Survey Details */}
              <div className="space-y-4">
                <SectionHeading>Survey Details</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Survey Type *" error={errors["surveyType"]}>
                    <Select
                      value={form.surveyType ?? ""}
                      onValueChange={(v) => patch({ surveyType: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select survey type" />
                      </SelectTrigger>
                      <SelectContent>
                        {SURVEY_TYPE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Team *" error={errors["team"]}>
                    <Select
                      value={form.team ?? "residential"}
                      onValueChange={(v) => patch({ team: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TEAM_OPTIONS.map((o) => (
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
                  <FormField label="Delivery Preference" error={errors["deliveryPreference"]}>
                    <Select
                      value={form.deliveryPreference ?? ""}
                      onValueChange={(v) => patch({ deliveryPreference: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {DELIVERY_PREFERENCE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Closing Date" error={errors["closingDate"]}>
                    <Input
                      type="date"
                      value={form.closingDate ?? ""}
                      onChange={(e) => patch({ closingDate: e.target.value })}
                    />
                  </FormField>
                  <FormField label="Requested Date" error={errors["requestedDate"]}>
                    <Input
                      type="date"
                      value={form.requestedDate ?? ""}
                      onChange={(e) => patch({ requestedDate: e.target.value })}
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Payment Terms" error={errors["paymentTerms"]}>
                    <Select
                      value={form.paymentTerms ?? ""}
                      onValueChange={(v) => patch({ paymentTerms: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_TERMS_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Locked Gates?" error={errors["lockedGates"]}>
                    <Select
                      value={form.lockedGates ?? ""}
                      onValueChange={(v) => patch({ lockedGates: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {LOCKED_GATES_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>
                <FormField label="Legal Description" error={errors["legalDescription"]}>
                  <Textarea
                    value={form.legalDescription ?? ""}
                    onChange={(e) => patch({ legalDescription: e.target.value })}
                    rows={2}
                    placeholder="If available"
                  />
                </FormField>
                <FormField label="Referral Source" error={errors["referralSource"]}>
                  <Select
                    value={form.referralSource ?? ""}
                    onValueChange={(v) => patch({ referralSource: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="How did the client hear about us?" />
                    </SelectTrigger>
                    <SelectContent>
                      {REFERRAL_SOURCE_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              </div>

              {/* On-Site Contact */}
              <div className="space-y-4">
                <SectionHeading>On-Site Contact (Optional)</SectionHeading>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <FormField label="First Name" error={errors["onsiteContactFirstName"]}>
                    <Input
                      value={form.onsiteContactFirstName ?? ""}
                      onChange={(e) => patch({ onsiteContactFirstName: e.target.value })}
                    />
                  </FormField>
                  <FormField label="Last Name" error={errors["onsiteContactLastName"]}>
                    <Input
                      value={form.onsiteContactLastName ?? ""}
                      onChange={(e) => patch({ onsiteContactLastName: e.target.value })}
                    />
                  </FormField>
                  <FormField label="Phone" error={errors["onsiteContactPhone"]}>
                    <Input
                      type="tel"
                      value={form.onsiteContactPhone ?? ""}
                      onChange={(e) => patch({ onsiteContactPhone: e.target.value })}
                    />
                  </FormField>
                </div>
              </div>

              {/* Billing Address */}
              <div className="space-y-4">
                <SectionHeading>Billing Address</SectionHeading>
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="modal-billing-same"
                    checked={form.billingAddressSameAsService ?? true}
                    onCheckedChange={(checked) =>
                      patch({ billingAddressSameAsService: Boolean(checked) })
                    }
                  />
                  <label htmlFor="modal-billing-same" className="text-sm font-medium cursor-pointer">
                    Billing address is the same as service address
                  </label>
                </div>
                {!form.billingAddressSameAsService && (
                  <>
                    <FormField label="Billing Street" error={errors["billingAddressLine1"]}>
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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <FormField label="City" error={errors["billingCity"]}>
                        <Input
                          value={form.billingCity ?? ""}
                          onChange={(e) => patch({ billingCity: e.target.value })}
                        />
                      </FormField>
                      <FormField label="State" error={errors["billingState"]}>
                        <Select
                          value={form.billingState ?? ""}
                          onValueChange={(v) => patch({ billingState: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="State" />
                          </SelectTrigger>
                          <SelectContent>
                            {US_STATES.map((s) => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormField>
                      <FormField label="ZIP" error={errors["billingZip"]}>
                        <Input
                          value={form.billingZip ?? ""}
                          onChange={(e) => patch({ billingZip: e.target.value })}
                        />
                      </FormField>
                    </div>
                  </>
                )}
              </div>

              {/* Internal Notes */}
              <div className="space-y-4">
                <SectionHeading>Internal</SectionHeading>
                <FormField label="Internal Notes" error={errors["internalNotes"]}>
                  <Textarea
                    value={form.internalNotes ?? ""}
                    onChange={(e) => patch({ internalNotes: e.target.value })}
                    placeholder="Access instructions, special requirements..."
                    rows={3}
                  />
                </FormField>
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
                className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loading ? "Submitting…" : "Submit Order"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
