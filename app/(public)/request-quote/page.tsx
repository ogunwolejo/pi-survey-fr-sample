"use client";

import type { ReactNode } from "react";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import {
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  User,
  MapPin,
  FileText,
  Phone,
  Settings,
  Plus,
  X,
} from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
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
import {
  US_STATES,
  SURVEY_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  PRIORITY_RADIO_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  COUNTY_OPTIONS,
} from "@/src/components/shared/form-constants";
import { PriorityRadioGroup } from "@/src/components/shared/PriorityRadioGroup";

// ── Zod schemas per step ──────────────────────────────────────────────────────

const contactSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(7, "Enter a valid phone number"),
  customerType: z.string().min(1, "Customer type is required"),
  company: z.string().optional(),
});

const propertySchema = z
  .object({
    propertyAddressLine1: z.string().min(5, "Street address is required"),
    propertyAddressLine2: z.string().optional(),
    propertyCity: z.string().min(2, "City is required"),
    propertyState: z.string().length(2, "Select a state"),
    propertyZip: z.string().min(5, "Enter a valid ZIP code"),
    propertyCounty: z.string().min(1, "County is required"),
    pin: z.string().min(1, "Parcel ID / PIN is required"),
    additionalPins: z.array(z.string()).optional(),
    propertyType: z.enum(
      ["sfr", "sfr_townhome", "apartment", "commercial", "vacant_land", "farm", "other"],
      { required_error: "Property type is required" }
    ),
    legalDescription: z.string().optional(),
    billingAddressSameAsService: z.boolean().default(true),
    billingAddressLine1: z.string().optional(),
    billingAddressLine2: z.string().optional(),
    billingCity: z.string().optional(),
    billingState: z.string().optional(),
    billingZip: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.billingAddressSameAsService) return;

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
  });

const surveySchema = z.object({
  surveyType: z.enum(
    ["boundary", "alta", "condominium", "topography", "other"],
    { required_error: "Select a survey type" }
  ),
  priority: z.enum(["normal", "high"]).default("normal"),
  closingDate: z.string().optional(),
  requestedDate: z.string().optional(),
  deliveryPreference: z.enum(["pdf_only", "pdf_usps", "pdf_fedex"]).optional(),
});

const onsiteSchema = z.object({
  onsiteContactFirstName: z.string().optional(),
  onsiteContactLastName: z.string().optional(),
  onsiteContactPhone: z.string().optional(),
  lockedGates: z.enum(["yes", "no", "na"]).optional(),
  referralSource: z.string().optional(),
  referralSourceOther: z.string().optional(),
});

type ContactData = z.infer<typeof contactSchema>;
type PropertyData = z.infer<typeof propertySchema>;
type SurveyData = z.infer<typeof surveySchema>;
type OnsiteData = z.infer<typeof onsiteSchema>;

// ── Step config ───────────────────────────────────────────────────────────────

const STEPS = [
  { label: "Contact", Icon: User },
  { label: "Property", Icon: MapPin },
  { label: "Survey", Icon: FileText },
  { label: "On-site", Icon: Phone },
  { label: "Review", Icon: Settings },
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

// ── Step 1 ────────────────────────────────────────────────────────────────────

function ContactStep({
  data,
  errors,
  onChange,
}: {
  data: Partial<ContactData>;
  errors: Record<string, string>;
  onChange: (d: Partial<ContactData>) => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Contact Information</h2>
        <p className="text-sm text-zinc-500 mt-0.5">Tell us who we&apos;re working with.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="First Name *" error={errors["firstName"]}>
          <Input
            value={data.firstName ?? ""}
            onChange={(e) => onChange({ firstName: e.target.value })}
            placeholder="Jane"
          />
        </FormField>
        <FormField label="Last Name *" error={errors["lastName"]}>
          <Input
            value={data.lastName ?? ""}
            onChange={(e) => onChange({ lastName: e.target.value })}
            placeholder="Smith"
          />
        </FormField>
        <FormField label="Email *" error={errors["email"]}>
          <Input
            type="email"
            value={data.email ?? ""}
            onChange={(e) => onChange({ email: e.target.value })}
            placeholder="jane@example.com"
          />
        </FormField>
        <FormField label="Phone *" error={errors["phone"]}>
          <Input
            type="tel"
            value={data.phone ?? ""}
            onChange={(e) => onChange({ phone: e.target.value })}
            placeholder="(555) 000-0000"
          />
        </FormField>
        <FormField label="Customer Type *" error={errors["customerType"]}>
          <Select
            value={data.customerType ?? ""}
            onValueChange={(v) => onChange({ customerType: v })}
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
        <FormField label="Company" error={errors["company"]}>
          <Input
            value={data.company ?? ""}
            onChange={(e) => onChange({ company: e.target.value })}
            placeholder="Optional"
            className="sm:col-span-2"
          />
        </FormField>
      </div>
    </div>
  );
}

// ── Step 2 ────────────────────────────────────────────────────────────────────

function PropertyStep({
  data,
  errors,
  onChange,
}: {
  data: Partial<PropertyData>;
  errors: Record<string, string>;
  onChange: (d: Partial<PropertyData>) => void;
}) {
  function handlePlaceSelect(address: ParsedAddress) {
    onChange({
      propertyAddressLine1: address.street,
      propertyCity: address.city,
      propertyState: address.state,
      propertyZip: address.zip,
      propertyCounty: address.county,
    });
  }

  function addPin() {
    onChange({ additionalPins: [...(data.additionalPins ?? []), ""] });
  }

  function updatePin(index: number, value: string) {
    const pins = [...(data.additionalPins ?? [])];
    pins[index] = value;
    onChange({ additionalPins: pins });
  }

  function removePin(index: number) {
    const pins = [...(data.additionalPins ?? [])];
    pins.splice(index, 1);
    onChange({ additionalPins: pins });
  }

  const billingSame = data.billingAddressSameAsService;
  useEffect(() => {
    if (billingSame !== true) return;
    onChange({
      billingAddressLine1: "",
      billingAddressLine2: "",
      billingCity: "",
      billingState: "",
      billingZip: "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billingSame]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Property Details</h2>
        <p className="text-sm text-zinc-500 mt-0.5">Where is the property to be surveyed?</p>
      </div>

      <FormField label="Street Address *" error={errors["propertyAddressLine1"]}>
        <AddressAutocomplete
          value={data.propertyAddressLine1 ?? ""}
          onChange={(e) => onChange({ propertyAddressLine1: e.target.value })}
          onPlaceSelect={handlePlaceSelect}
          placeholder="Start typing an address…"
        />
      </FormField>
      <FormField label="Address Line 2" error={errors["propertyAddressLine2"]}>
        <Input
          value={data.propertyAddressLine2 ?? ""}
          onChange={(e) => onChange({ propertyAddressLine2: e.target.value })}
          placeholder="Unit, Suite, etc. (optional)"
        />
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField label="City *" error={errors["propertyCity"]}>
          <Input
            value={data.propertyCity ?? ""}
            onChange={(e) => onChange({ propertyCity: e.target.value })}
            placeholder="Dallas"
          />
        </FormField>
        <FormField label="State *" error={errors["propertyState"]}>
          <Select
            value={data.propertyState ?? ""}
            onValueChange={(v) => onChange({ propertyState: v })}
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
            value={data.propertyZip ?? ""}
            onChange={(e) => onChange({ propertyZip: e.target.value })}
            placeholder="75201"
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="County *" error={errors["propertyCounty"]}>
          <Select
            value={data.propertyCounty ?? ""}
            onValueChange={(v) => onChange({ propertyCounty: v })}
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
        <FormField label="Property Type *" error={errors["propertyType"]}>
          <Select
            value={data.propertyType ?? ""}
            onValueChange={(v) => onChange({ propertyType: v as PropertyData["propertyType"] })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select property type" />
            </SelectTrigger>
            <SelectContent>
              {PROPERTY_TYPE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label="Primary PIN / Parcel ID *" error={errors["pin"]}>
        <Input
          value={data.pin ?? ""}
          onChange={(e) => onChange({ pin: e.target.value })}
          placeholder="e.g. 00-1234-5678-0000"
        />
      </FormField>

      {/* Additional PINs */}
      <div className="space-y-2">
        <Label className="text-sm font-medium text-zinc-700">Additional PINs</Label>
        {(data.additionalPins ?? []).map((pin, i) => (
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
              className="p-2 text-zinc-400 hover:text-red-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
              aria-label="Remove PIN"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addPin}
          className="flex items-center gap-1.5 text-sm text-[#FF8401] hover:text-[#E67601] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
        >
          <Plus className="h-4 w-4" />
          Add another PIN
        </button>
      </div>

      <FormField label="Legal Description" error={errors["legalDescription"]}>
        <Textarea
          value={data.legalDescription ?? ""}
          onChange={(e) => onChange({ legalDescription: e.target.value })}
          placeholder="Legal property description (optional)"
          rows={2}
        />
      </FormField>

      {/* Billing address toggle */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center gap-2.5">
          <Checkbox
            id="billingAddressSameAsService"
            checked={data.billingAddressSameAsService ?? true}
            onCheckedChange={(checked) =>
              onChange({ billingAddressSameAsService: checked === true })
            }
          />
          <Label
            htmlFor="billingAddressSameAsService"
            className="text-sm font-medium text-zinc-700 cursor-pointer select-none"
          >
            Billing address is the same as service address
          </Label>
        </div>

        <div
          className={`overflow-hidden transition-all duration-300 ${
            data.billingAddressSameAsService === false ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="space-y-4 pt-2">
            <FormField label="Billing Address Line 1 *" error={errors["billingAddressLine1"]}>
              <AddressAutocomplete
                value={data.billingAddressLine1 ?? ""}
                onChange={(e) => onChange({ billingAddressLine1: e.target.value })}
                onPlaceSelect={(addr: ParsedAddress) => {
                  onChange({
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
                value={data.billingAddressLine2 ?? ""}
                onChange={(e) => onChange({ billingAddressLine2: e.target.value })}
                placeholder="Unit, Suite, etc. (optional)"
              />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="Billing City *" error={errors["billingCity"]}>
                <Input
                  value={data.billingCity ?? ""}
                  onChange={(e) => onChange({ billingCity: e.target.value })}
                  placeholder="City"
                />
              </FormField>
              <FormField label="Billing State *" error={errors["billingState"]}>
                <Select
                  value={data.billingState ?? ""}
                  onValueChange={(v) => onChange({ billingState: v })}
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
              <FormField label="Billing ZIP *" error={errors["billingZip"]}>
                <Input
                  value={data.billingZip ?? ""}
                  onChange={(e) => onChange({ billingZip: e.target.value })}
                  placeholder="ZIP code"
                />
              </FormField>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Step 3 ────────────────────────────────────────────────────────────────────

function SurveyStep({
  data,
  errors,
  onChange,
}: {
  data: Partial<SurveyData>;
  errors: Record<string, string>;
  onChange: (d: Partial<SurveyData>) => void;
}) {
  const today = new Date().toISOString().split("T")[0] ?? "";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Survey Requirements</h2>
        <p className="text-sm text-zinc-500 mt-0.5">Tell us what type of survey you need.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Survey Type *" error={errors["surveyType"]}>
          <Select
            value={data.surveyType ?? ""}
            onValueChange={(v) => onChange({ surveyType: v as SurveyData["surveyType"] })}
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

        <FormField label="Priority" error={errors["priority"]}>
          <PriorityRadioGroup
            value={data.priority}
            onChange={(v) => onChange({ priority: v })}
          />
        </FormField>

        <FormField label="Closing Date" error={errors["closingDate"]}>
          <Input
            type="date"
            value={data.closingDate ?? ""}
            onChange={(e) => onChange({ closingDate: e.target.value })}
            min={today}
          />
        </FormField>

        <FormField label="Requested Survey Date" error={errors["requestedDate"]}>
          <Input
            type="date"
            value={data.requestedDate ?? ""}
            onChange={(e) => onChange({ requestedDate: e.target.value })}
            min={today}
          />
        </FormField>
      </div>

      <FormField label="Delivery Preference" error={errors["deliveryPreference"]}>
        <Select
          value={data.deliveryPreference ?? ""}
          onValueChange={(v) => onChange({ deliveryPreference: v as SurveyData["deliveryPreference"] })}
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
  );
}

// ── Step 4 ────────────────────────────────────────────────────────────────────

function OnsiteStep({
  data,
  errors,
  onChange,
}: {
  data: Partial<OnsiteData>;
  errors: Record<string, string>;
  onChange: (d: Partial<OnsiteData>) => void;
}) {
  const showOther = data.referralSource === "Other";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">On-site Contact & Access</h2>
        <p className="text-sm text-zinc-500 mt-0.5">
          Who should our crew contact on the day of the survey?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="On-site First Name" error={errors["onsiteContactFirstName"]}>
          <Input
            value={data.onsiteContactFirstName ?? ""}
            onChange={(e) => onChange({ onsiteContactFirstName: e.target.value })}
            placeholder="Optional"
          />
        </FormField>
        <FormField label="On-site Last Name" error={errors["onsiteContactLastName"]}>
          <Input
            value={data.onsiteContactLastName ?? ""}
            onChange={(e) => onChange({ onsiteContactLastName: e.target.value })}
            placeholder="Optional"
          />
        </FormField>
        <FormField label="On-site Phone" error={errors["onsiteContactPhone"]}>
          <Input
            type="tel"
            value={data.onsiteContactPhone ?? ""}
            onChange={(e) => onChange({ onsiteContactPhone: e.target.value })}
            placeholder="(555) 000-0000"
          />
        </FormField>
        <FormField label="Locked Gates?" error={errors["lockedGates"]}>
          <Select
            value={data.lockedGates ?? ""}
            onValueChange={(v) => onChange({ lockedGates: v as OnsiteData["lockedGates"] })}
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

      <FormField label="How did you hear about us?" error={errors["referralSource"]}>
        <Select
          value={data.referralSource ?? ""}
          onValueChange={(v) => onChange({ referralSource: v, referralSourceOther: v !== "Other" ? undefined : data.referralSourceOther })}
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

      {showOther && (
        <FormField label="Please specify" error={errors["referralSourceOther"]}>
          <Input
            value={data.referralSourceOther ?? ""}
            onChange={(e) => onChange({ referralSourceOther: e.target.value })}
            placeholder="Tell us how you found us"
          />
        </FormField>
      )}
    </div>
  );
}

// ── Step 5 — Review ───────────────────────────────────────────────────────────

function ReviewStep({
  contact,
  property,
  survey,
  onsite,
}: {
  contact: Partial<ContactData>;
  property: Partial<PropertyData>;
  survey: Partial<SurveyData>;
  onsite: Partial<OnsiteData>;
}) {
  const surveyLabel = SURVEY_TYPE_OPTIONS.find((o) => o.value === survey.surveyType)?.label ?? survey.surveyType ?? "—";
  const propertyTypeLabel = PROPERTY_TYPE_OPTIONS.find((o) => o.value === property.propertyType)?.label ?? "—";
  const deliveryLabel = DELIVERY_PREFERENCE_OPTIONS.find((o) => o.value === survey.deliveryPreference)?.label ?? "—";
  const priorityLabel = PRIORITY_RADIO_OPTIONS.find((o) => o.value === survey.priority)?.label ?? "Normal";
  const lockedGatesLabel = LOCKED_GATES_OPTIONS.find((o) => o.value === onsite.lockedGates)?.label ?? "—";

  function Row({ label, value }: { label: string; value?: string }) {
    if (!value || value === "—") return null;
    return (
      <div className="flex justify-between gap-4 py-1.5 border-b border-zinc-100 last:border-0">
        <span className="text-sm text-zinc-500 shrink-0">{label}</span>
        <span className="text-sm text-zinc-900 text-right font-medium">{value}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-zinc-900">Review Your Request</h2>
        <p className="text-sm text-zinc-500 mt-0.5">
          Please confirm everything looks correct before submitting.
        </p>
      </div>

      <div className="space-y-4">
        <div className="bg-zinc-50 rounded-xl border border-zinc-100 px-4 py-3">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Contact</h3>
          <Row label="Name" value={`${contact.firstName ?? ""} ${contact.lastName ?? ""}`.trim()} />
          <Row label="Email" value={contact.email} />
          <Row label="Phone" value={contact.phone} />
          <Row label="Company" value={contact.company} />
        </div>

        <div className="bg-zinc-50 rounded-xl border border-zinc-100 px-4 py-3">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Property</h3>
          <Row label="Address" value={[property.propertyAddressLine1, property.propertyAddressLine2].filter(Boolean).join(", ")} />
          <Row label="City / State / ZIP" value={`${property.propertyCity ?? ""}, ${property.propertyState ?? ""} ${property.propertyZip ?? ""}`.trim()} />
          <Row label="County" value={property.propertyCounty} />
          <Row label="Property Type" value={propertyTypeLabel !== "—" ? propertyTypeLabel : undefined} />
          <Row label="Primary PIN" value={property.pin} />
          {(property.additionalPins ?? []).length > 0 && (
            <Row label="Additional PINs" value={(property.additionalPins ?? []).join(", ")} />
          )}
        </div>

        <div className="bg-zinc-50 rounded-xl border border-zinc-100 px-4 py-3">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Survey</h3>
          <Row label="Survey Type" value={surveyLabel} />
          <Row label="Priority" value={priorityLabel} />
          <Row label="Closing Date" value={survey.closingDate} />
          <Row label="Requested Date" value={survey.requestedDate} />
          <Row label="Delivery" value={deliveryLabel !== "—" ? deliveryLabel : undefined} />
        </div>

        {(onsite.onsiteContactFirstName || onsite.lockedGates) && (
          <div className="bg-zinc-50 rounded-xl border border-zinc-100 px-4 py-3">
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">On-site</h3>
            {(onsite.onsiteContactFirstName || onsite.onsiteContactLastName) && (
              <Row
                label="On-site Contact"
                value={`${onsite.onsiteContactFirstName ?? ""} ${onsite.onsiteContactLastName ?? ""}`.trim()}
              />
            )}
            <Row label="On-site Phone" value={onsite.onsiteContactPhone} />
            <Row label="Locked Gates" value={lockedGatesLabel !== "—" ? lockedGatesLabel : undefined} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

interface FormState {
  contact: Partial<ContactData>;
  property: Partial<PropertyData>;
  survey: Partial<SurveyData>;
  onsite: Partial<OnsiteData>;
}

interface DraftInfo {
  id: string;
  quoteNumber: string;
}

interface ResumeData {
  id: string;
  status: string;
  lastCompletedStep: number;
  surveyType?: string | null;
  propertyAddressLine1?: string;
  propertyAddressLine2?: string;
  propertyCity?: string;
  propertyState?: string;
  propertyZip?: string;
  propertyCounty?: string;
  pin?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

export default function RequestQuotePage() {
  return (
    <Suspense>
      <RequestQuoteContent />
    </Suspense>
  );
}

function RequestQuoteContent() {
  const searchParams = useSearchParams();
  const resumeId = searchParams?.get("resume") ?? null;

  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<FormState>({
    contact: {},
    property: {},
    survey: {},
    onsite: {},
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftInfo | null>(null);
  const [creatingDraft, setCreatingDraft] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(!!resumeId);
  const [resumeError, setResumeError] = useState<string | null>(null);

  useEffect(() => {
    if (!resumeId) return;

    setResumeLoading(true);
    api
      .get<ResumeData>(`/api/quote-requests/resume/${resumeId}`, { authRequired: false })
      .then((res) => {
        const d = res.data;
        setDraft({ id: d.id, quoteNumber: resumeId });
        setFormData((f) => ({
          ...f,
          contact: {
            ...f.contact,
            firstName: d.firstName ?? "",
            lastName: d.lastName ?? "",
            email: d.email ?? "",
          },
          property: {
            ...f.property,
            propertyAddressLine1: d.propertyAddressLine1 ?? "",
            propertyAddressLine2: d.propertyAddressLine2 ?? "",
            propertyCity: d.propertyCity ?? "",
            propertyState: d.propertyState ?? "",
            propertyZip: d.propertyZip ?? "",
            propertyCounty: d.propertyCounty ?? "",
            pin: d.pin ?? "",
          },
          survey: {
            ...f.survey,
            surveyType: d.surveyType as SurveyData["surveyType"] | undefined ?? undefined,
          },
        }));
        // Navigate to the step after the last completed step (0-indexed)
        setStep(Math.min(d.lastCompletedStep, STEPS.length - 1));
        setResumeLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiClientError && err.status === 410) {
          setResumeError("This quote has already been submitted. You can start a new one below.");
        } else {
          setResumeError("Quote not found. You can start a new quote below.");
        }
        setResumeLoading(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId]);

  const schemas = [contactSchema, propertySchema, surveySchema, onsiteSchema] as const;

  function validateStep(currentStep: number): boolean {
    if (currentStep >= schemas.length) return true;

    const schema = schemas[currentStep as 0 | 1 | 2 | 3];
    const data =
      currentStep === 0
        ? formData.contact
        : currentStep === 1
        ? formData.property
        : currentStep === 2
        ? formData.survey
        : formData.onsite;

    const result = schema.safeParse(data);
    if (!result.success) {
      const newErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (key !== undefined) newErrors[String(key)] = issue.message;
      });
      setErrors(newErrors);
      return false;
    }
    setErrors({});
    return true;
  }

  async function createDraftQuote(): Promise<boolean> {
    setCreatingDraft(true);
    setSubmitError(null);
    try {
      const { contact } = formData;
      const res = await api.post<{ data?: { id: string; quoteNumber: string } }>(
        "/api/quote-requests/draft",
        {
          firstName: contact.firstName,
          lastName: contact.lastName,
          email: contact.email,
          phone: contact.phone,
          customerType: contact.customerType,
        },
        { authRequired: false }
      );

      const quoteData = (res as { data?: { id: string; quoteNumber: string } }).data;
      if (quoteData) {
        setDraft({ id: quoteData.id, quoteNumber: quoteData.quoteNumber });
      }
      return true;
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : "Failed to save contact info. Please try again."
      );
      return false;
    } finally {
      setCreatingDraft(false);
    }
  }

  async function handleNext() {
    if (!validateStep(step)) return;

    if (step === 0 && !draft) {
      const ok = await createDraftQuote();
      if (!ok) return;
    }

    setStep((s) => s + 1);
  }

  function handleBack() {
    setErrors({});
    setStep((s) => s - 1);
  }

  async function handleSubmit() {
    if (!draft) return;

    setSubmitting(true);
    setSubmitError(null);

    const { property, survey, onsite } = formData;
    const referralSource =
      onsite.referralSource === "Other"
        ? (onsite.referralSourceOther ?? "Other")
        : onsite.referralSource;

    try {
      const res = await api.put<{ data?: { quoteNumber?: string; id: string } }>(
        `/api/quote-requests/${draft.id}/finalize`,
        {
          propertyAddressLine1: property.propertyAddressLine1,
          propertyAddressLine2: property.propertyAddressLine2,
          propertyCity: property.propertyCity,
          propertyState: property.propertyState,
          propertyZip: property.propertyZip,
          propertyCounty: property.propertyCounty,
          pin: property.pin,
          additionalPins: (property.additionalPins ?? []).filter(Boolean),
          propertyType: property.propertyType,
          legalDescription: property.legalDescription,
          billingAddressSameAsService: property.billingAddressSameAsService ?? true,
          ...(property.billingAddressSameAsService === false
            ? {
                billingAddressLine1: property.billingAddressLine1,
                billingAddressLine2: property.billingAddressLine2,
                billingCity: property.billingCity,
                billingState: property.billingState,
                billingZip: property.billingZip,
              }
            : {}),
          surveyType: survey.surveyType,
          priority: survey.priority,
          closingDate: survey.closingDate,
          deliveryPreference: survey.deliveryPreference,
          onsiteContactFirstName: onsite.onsiteContactFirstName,
          onsiteContactLastName: onsite.onsiteContactLastName,
          onsiteContactPhone: onsite.onsiteContactPhone,
          lockedGates: onsite.lockedGates,
          referralSource,
        },
        { authRequired: false }
      );

      const ref =
        (res as { data?: { quoteNumber?: string } }).data?.quoteNumber ??
        draft.quoteNumber;
      setReferenceNumber(ref);
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : "Submission failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ── Resume loading state ──────────────────────────────────────────────────────
  if (resumeLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-10 h-10 rounded-full border-4 border-zinc-200 border-t-[#FF8401] animate-spin" />
        <p className="text-sm text-zinc-500">Loading your saved quote…</p>
      </div>
    );
  }

  // ── Success state ─────────────────────────────────────────────────────────────
  if (referenceNumber) {
    return (
      <div className="text-center py-12">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-5">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Quote Request Submitted!</h1>
        <p className="text-zinc-500 mb-8 max-w-md mx-auto">
          Our team will review your request and get back to you within 1–2 business days with a
          custom quote.
        </p>
        <div className="inline-block bg-orange-50 border border-orange-200 rounded-xl px-8 py-5">
          <p className="text-sm text-orange-700 font-medium uppercase tracking-wide mb-1">
            Reference Number
          </p>
          <p className="text-3xl font-mono font-bold text-[#FF8401]">{referenceNumber}</p>
        </div>
        <p className="mt-5 text-sm text-zinc-400">Please save this reference number for your records.</p>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────────
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900">Request a Quote</h1>
        <p className="text-zinc-500 mt-1 text-sm">
          Fill out the form below and we&apos;ll prepare a custom quote for your survey needs.
        </p>
      </div>

      {resumeError && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
          <p className="text-sm font-medium text-amber-800">{resumeError}</p>
          <p className="text-xs text-amber-600 mt-0.5">Feel free to fill out a fresh request below.</p>
        </div>
      )}

      {draft && (
        <div className="mb-6 flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-2.5">
          <span className="text-sm text-orange-700">Quote Reference:</span>
          <span className="font-mono font-bold text-[#FF8401]">{draft.quoteNumber}</span>
          <span className="ml-auto text-xs text-orange-500 font-medium uppercase tracking-wide">Draft</span>
        </div>
      )}

      {/* Step progress */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => {
          const isActive = i === step;
          const isComplete = i < step;
          return (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div
                className={`flex items-center gap-2 shrink-0 ${
                  isActive ? "text-[#FF8401]" : isComplete ? "text-green-600" : "text-zinc-400"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors ${
                    isActive
                      ? "border-[#FF8401] bg-orange-50 text-[#FF8401]"
                      : isComplete
                      ? "border-green-500 bg-green-50 text-green-600"
                      : "border-zinc-200 bg-white text-zinc-400"
                  }`}
                >
                  {isComplete ? "✓" : i + 1}
                </div>
                <span className="text-sm font-medium hidden sm:block">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-3 transition-colors ${
                    i < step ? "bg-green-400" : "bg-zinc-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Panel */}
      <div className="bg-card rounded-xl border border-border shadow-sm p-6 sm:p-8">
        {step === 0 && (
          <ContactStep
            data={formData.contact}
            errors={errors}
            onChange={(d) => setFormData((f) => ({ ...f, contact: { ...f.contact, ...d } }))}
          />
        )}
        {step === 1 && (
          <PropertyStep
            data={formData.property}
            errors={errors}
            onChange={(d) => setFormData((f) => ({ ...f, property: { ...f.property, ...d } }))}
          />
        )}
        {step === 2 && (
          <SurveyStep
            data={formData.survey}
            errors={errors}
            onChange={(d) => setFormData((f) => ({ ...f, survey: { ...f.survey, ...d } }))}
          />
        )}
        {step === 3 && (
          <OnsiteStep
            data={formData.onsite}
            errors={errors}
            onChange={(d) => setFormData((f) => ({ ...f, onsite: { ...f.onsite, ...d } }))}
          />
        )}
        {step === 4 && (
          <ReviewStep
            contact={formData.contact}
            property={formData.property}
            survey={formData.survey}
            onsite={formData.onsite}
          />
        )}

        {submitError && (
          <div className="mt-5 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {submitError}
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-zinc-100">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={handleBack} className="gap-1.5">
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <div />
          )}
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={handleNext}
              disabled={creatingDraft}
              className="bg-[#FF8401] hover:bg-[#E67601] text-white gap-1.5"
            >
              {creatingDraft ? "Saving…" : "Next"}
              {!creatingDraft && <ChevronRight className="h-4 w-4" />}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-[#FF8401] hover:bg-[#E67601] text-white min-w-[160px]"
            >
              {submitting ? "Submitting…" : "Submit Request"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
