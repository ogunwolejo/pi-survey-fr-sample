"use client";

import type { ReactNode } from "react";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import {
  User,
  MapPin,
  ClipboardList,
  Phone,
  CheckCircle,
  AlertCircle,
  Plus,
  X,
  Loader2,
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
  COUNTY_OPTIONS,
  CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  PRIORITY_RADIO_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  getLabelByValue,
} from "@/src/components/shared/form-constants";
import { PriorityRadioGroup } from "@/src/components/shared/PriorityRadioGroup";

// ── Zod schemas per step ─────────────────────────────────────────────────────

const contactSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email address"),
  phone: z.string().min(7, "Enter a valid phone number"),
  company: z.string().optional(),
  customerType: z.string().optional(),
});

const propertySchema = z.object({
  propertyAddressLine1: z.string().min(5, "Street address is required"),
  propertyAddressLine2: z.string().optional(),
  propertyCity: z.string().min(2, "City is required"),
  propertyState: z.string().length(2, "Select a state"),
  propertyZip: z.string().min(5, "Enter a valid ZIP code"),
  propertyCounty: z.string().min(1, "County is required"),
  pin: z.string().min(1, "PIN / Parcel ID is required"),
  additionalPins: z.array(z.string()).optional(),
  propertyType: z.string().optional(),
  legalDescription: z.string().optional(),
  billingAddressSameAsService: z.boolean().default(true),
  billingAddressLine1: z.string().optional(),
  billingAddressLine2: z.string().optional(),
  billingCity: z.string().optional(),
  billingState: z.string().optional(),
  billingZip: z.string().optional(),
});

const surveySchema = z.object({
  surveyType: z.string().min(1, "Select a survey type"),
  priority: z.enum(["normal", "high"]).default("normal"),
  closingDate: z.string().optional(),
  requestedDate: z.string().optional(),
  deliveryPreference: z.string().optional(),
});

const onsiteSchema = z.object({
  onsiteContactFirstName: z.string().optional(),
  onsiteContactLastName: z.string().optional(),
  onsiteContactPhone: z.string().optional(),
  lockedGates: z.string().optional(),
  referralSource: z.string().optional(),
  referralSourceOther: z.string().optional(),
});

type ContactData = z.infer<typeof contactSchema>;
type PropertyData = z.infer<typeof propertySchema>;
type SurveyData = z.infer<typeof surveySchema>;
type OnsiteData = z.infer<typeof onsiteSchema>;

interface FormState {
  contact: Partial<ContactData>;
  property: Partial<PropertyData>;
  survey: Partial<SurveyData>;
  onsite: Partial<OnsiteData>;
}

// ── Steps ────────────────────────────────────────────────────────────────────

const STEPS = [
  { label: "Contact", icon: User },
  { label: "Property", icon: MapPin },
  { label: "Survey", icon: ClipboardList },
  { label: "On-site", icon: Phone },
  { label: "Review", icon: CheckCircle },
] as const;

// ── Helpers ──────────────────────────────────────────────────────────────────

function FormField({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-zinc-700">{label}</Label>
      {children}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
      {description && <p className="text-sm text-zinc-500 mt-0.5">{description}</p>}
    </div>
  );
}

// ── Step components ──────────────────────────────────────────────────────────

function ContactStep({
  data,
  errors,
  patch,
}: {
  data: Partial<ContactData>;
  errors: Record<string, string>;
  patch: (u: Partial<ContactData>) => void;
}) {
  return (
    <div>
      <SectionHeader title="Contact Information" description="Who should we contact about this order?" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="First Name *" error={errors["firstName"]}>
          <Input value={data.firstName ?? ""} onChange={(e) => patch({ firstName: e.target.value })} placeholder="Jane" data-error={errors["firstName"] ? "true" : undefined} />
        </FormField>
        <FormField label="Last Name *" error={errors["lastName"]}>
          <Input value={data.lastName ?? ""} onChange={(e) => patch({ lastName: e.target.value })} placeholder="Smith" />
        </FormField>
        <FormField label="Email *" error={errors["email"]}>
          <Input type="email" value={data.email ?? ""} onChange={(e) => patch({ email: e.target.value })} placeholder="jane@example.com" />
        </FormField>
        <FormField label="Phone *" error={errors["phone"]}>
          <Input type="tel" value={data.phone ?? ""} onChange={(e) => patch({ phone: e.target.value })} placeholder="(555) 000-0000" />
        </FormField>
        <FormField label="Company" error={errors["company"]}>
          <Input value={data.company ?? ""} onChange={(e) => patch({ company: e.target.value })} placeholder="Optional" />
        </FormField>
        <FormField label="I am a…" error={errors["customerType"]}>
          <Select value={data.customerType ?? ""} onValueChange={(v) => patch({ customerType: v })}>
            <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
            <SelectContent>
              {CUSTOMER_TYPE_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>
    </div>
  );
}

function PropertyStep({
  data,
  errors,
  patch,
}: {
  data: Partial<PropertyData>;
  errors: Record<string, string>;
  patch: (u: Partial<PropertyData>) => void;
}) {
  function handlePlaceSelect(address: ParsedAddress) {
    patch({
      propertyAddressLine1: address.street,
      propertyCity: address.city,
      propertyState: address.state,
      propertyZip: address.zip,
      propertyCounty: address.county,
    });
  }

  const additionalPins = data.additionalPins ?? [];

  return (
    <div>
      <SectionHeader title="Property Location" description="Where is the survey site?" />
      <div className="space-y-4">
        <FormField label="Street Address *" error={errors["propertyAddressLine1"]}>
          <AddressAutocomplete
            value={data.propertyAddressLine1 ?? ""}
            onChange={(e) => patch({ propertyAddressLine1: e.target.value })}
            onPlaceSelect={handlePlaceSelect}
            placeholder="Start typing an address…"
            data-error={errors["propertyAddressLine1"] ? "true" : undefined}
          />
        </FormField>
        <FormField label="Address Line 2" error={errors["propertyAddressLine2"]}>
          <Input value={data.propertyAddressLine2 ?? ""} onChange={(e) => patch({ propertyAddressLine2: e.target.value })} placeholder="Apt, Suite, etc." />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="City *" error={errors["propertyCity"]}>
            <Input value={data.propertyCity ?? ""} onChange={(e) => patch({ propertyCity: e.target.value })} />
          </FormField>
          <FormField label="State *" error={errors["propertyState"]}>
            <Select value={data.propertyState ?? ""} onValueChange={(v) => patch({ propertyState: v })}>
              <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
              <SelectContent>{US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
          <FormField label="ZIP *" error={errors["propertyZip"]}>
            <Input value={data.propertyZip ?? ""} onChange={(e) => patch({ propertyZip: e.target.value })} placeholder="60601" />
          </FormField>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="County *" error={errors["propertyCounty"]}>
            <Select value={data.propertyCounty ?? ""} onValueChange={(v) => patch({ propertyCounty: v })}>
              <SelectTrigger><SelectValue placeholder="Select county" /></SelectTrigger>
              <SelectContent>{COUNTY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
          <FormField label="Property Type" error={errors["propertyType"]}>
            <Select value={data.propertyType ?? ""} onValueChange={(v) => patch({ propertyType: v })}>
              <SelectTrigger><SelectValue placeholder="Select type (optional)" /></SelectTrigger>
              <SelectContent>{PROPERTY_TYPE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
        </div>
        <FormField label="Primary PIN / Parcel ID *" error={errors["pin"]}>
          <Input value={data.pin ?? ""} onChange={(e) => patch({ pin: e.target.value })} placeholder="XX-XX-XXX-XXX-XXXX" data-error={errors["pin"] ? "true" : undefined} />
        </FormField>
        <div className="space-y-2">
          <Label className="text-sm font-medium text-zinc-700">Additional PINs</Label>
          {additionalPins.map((pin, i) => (
            <div key={i} className="flex gap-2">
              <Input value={pin} onChange={(e) => { const pins = [...additionalPins]; pins[i] = e.target.value; patch({ additionalPins: pins }); }} placeholder={`Additional PIN ${i + 1}`} className="flex-1" />
              <button type="button" onClick={() => { const pins = [...additionalPins]; pins.splice(i, 1); patch({ additionalPins: pins }); }} className="p-2 text-zinc-400 hover:text-red-500"><X className="h-4 w-4" /></button>
            </div>
          ))}
          <button type="button" onClick={() => patch({ additionalPins: [...additionalPins, ""] })} className="flex items-center gap-1.5 text-sm text-[#FF8401] hover:text-[#E67601] font-medium">
            <Plus className="h-4 w-4" /> Add another PIN
          </button>
        </div>
        <FormField label="Legal Description" error={errors["legalDescription"]}>
          <Textarea value={data.legalDescription ?? ""} onChange={(e) => patch({ legalDescription: e.target.value })} placeholder="If available" rows={2} />
        </FormField>
        <div className="pt-4 border-t border-border">
          <div className="flex items-center gap-3 mb-4">
            <Checkbox id="billing-same" checked={data.billingAddressSameAsService ?? true} onCheckedChange={(c) => patch({ billingAddressSameAsService: Boolean(c) })} />
            <label htmlFor="billing-same" className="text-sm font-medium cursor-pointer">Billing address is the same as service address</label>
          </div>
          {!data.billingAddressSameAsService && (
            <div className="space-y-4 animate-in slide-in-from-top-2 duration-200">
              <FormField label="Billing Street" error={errors["billingAddressLine1"]}>
                <Input value={data.billingAddressLine1 ?? ""} onChange={(e) => patch({ billingAddressLine1: e.target.value })} />
              </FormField>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField label="City" error={errors["billingCity"]}>
                  <Input value={data.billingCity ?? ""} onChange={(e) => patch({ billingCity: e.target.value })} />
                </FormField>
                <FormField label="State" error={errors["billingState"]}>
                  <Select value={data.billingState ?? ""} onValueChange={(v) => patch({ billingState: v })}>
                    <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                    <SelectContent>{US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </FormField>
                <FormField label="ZIP" error={errors["billingZip"]}>
                  <Input value={data.billingZip ?? ""} onChange={(e) => patch({ billingZip: e.target.value })} />
                </FormField>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SurveyStep({
  data,
  errors,
  patch,
}: {
  data: Partial<SurveyData>;
  errors: Record<string, string>;
  patch: (u: Partial<SurveyData>) => void;
}) {
  const today = new Date().toISOString().split("T")[0] ?? "";
  return (
    <div>
      <SectionHeader title="Survey Details" description="What type of survey and when do you need it?" />
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Survey Type *" error={errors["surveyType"]}>
            <Select value={data.surveyType ?? ""} onValueChange={(v) => patch({ surveyType: v })}>
              <SelectTrigger data-error={errors["surveyType"] ? "true" : undefined}><SelectValue placeholder="Select survey type" /></SelectTrigger>
              <SelectContent>{SURVEY_TYPE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
          <FormField label="Priority" error={errors["priority"]}>
            <PriorityRadioGroup
              value={data.priority}
              onChange={(v) => patch({ priority: v })}
            />
          </FormField>
          <FormField label="Closing Date" error={errors["closingDate"]}>
            <Input type="date" value={data.closingDate ?? ""} onChange={(e) => patch({ closingDate: e.target.value })} min={today} />
          </FormField>
          <FormField label="Requested Survey Date" error={errors["requestedDate"]}>
            <Input type="date" value={data.requestedDate ?? ""} onChange={(e) => patch({ requestedDate: e.target.value })} min={today} />
          </FormField>
        </div>
        <FormField label="Delivery Preference" error={errors["deliveryPreference"]}>
          <Select value={data.deliveryPreference ?? ""} onValueChange={(v) => patch({ deliveryPreference: v })}>
            <SelectTrigger><SelectValue placeholder="Select delivery method (optional)" /></SelectTrigger>
            <SelectContent>{DELIVERY_PREFERENCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
      </div>
    </div>
  );
}

function OnsiteStep({
  data,
  errors,
  patch,
}: {
  data: Partial<OnsiteData>;
  errors: Record<string, string>;
  patch: (u: Partial<OnsiteData>) => void;
}) {
  return (
    <div>
      <SectionHeader title="On-site Contact & Access" description="Who should our crew contact on the day of the survey?" />
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="On-site First Name" error={errors["onsiteContactFirstName"]}>
            <Input value={data.onsiteContactFirstName ?? ""} onChange={(e) => patch({ onsiteContactFirstName: e.target.value })} placeholder="Optional" />
          </FormField>
          <FormField label="On-site Last Name" error={errors["onsiteContactLastName"]}>
            <Input value={data.onsiteContactLastName ?? ""} onChange={(e) => patch({ onsiteContactLastName: e.target.value })} placeholder="Optional" />
          </FormField>
          <FormField label="On-site Phone" error={errors["onsiteContactPhone"]}>
            <Input type="tel" value={data.onsiteContactPhone ?? ""} onChange={(e) => patch({ onsiteContactPhone: e.target.value })} placeholder="(555) 000-0000" />
          </FormField>
          <FormField label="Locked Gates?" error={errors["lockedGates"]}>
            <Select value={data.lockedGates ?? ""} onValueChange={(v) => patch({ lockedGates: v })}>
              <SelectTrigger><SelectValue placeholder="Select (optional)" /></SelectTrigger>
              <SelectContent>{LOCKED_GATES_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
        </div>
        <FormField label="How did you hear about us?" error={errors["referralSource"]}>
          <Select value={data.referralSource ?? ""} onValueChange={(v) => patch({ referralSource: v, referralSourceOther: v !== "Other" ? undefined : data.referralSourceOther })}>
            <SelectTrigger><SelectValue placeholder="Select (optional)" /></SelectTrigger>
            <SelectContent>{REFERRAL_SOURCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
        {data.referralSource === "Other" && (
          <FormField label="Please specify" error={errors["referralSourceOther"]}>
            <Input value={data.referralSourceOther ?? ""} onChange={(e) => patch({ referralSourceOther: e.target.value })} placeholder="Tell us how you found us" />
          </FormField>
        )}
      </div>
    </div>
  );
}

function ReviewStep({ formData }: { formData: FormState }) {
  const { contact, property, survey, onsite } = formData;
  return (
    <div>
      <SectionHeader title="Review Your Order" description="Please verify all the information below before submitting." />
      <div className="space-y-6">
        <ReviewCard title="Contact">
          <ReviewRow label="Name" value={`${contact.firstName ?? ""} ${contact.lastName ?? ""}`} />
          <ReviewRow label="Email" value={contact.email} />
          <ReviewRow label="Phone" value={contact.phone} />
          {contact.company && <ReviewRow label="Company" value={contact.company} />}
          {contact.customerType && <ReviewRow label="Type" value={getLabelByValue(CUSTOMER_TYPE_OPTIONS, contact.customerType)} />}
        </ReviewCard>
        <ReviewCard title="Property">
          <ReviewRow label="Address" value={`${property.propertyAddressLine1 ?? ""}, ${property.propertyCity ?? ""}, ${property.propertyState ?? ""} ${property.propertyZip ?? ""}`} />
          <ReviewRow label="County" value={getLabelByValue(COUNTY_OPTIONS, property.propertyCounty)} />
          <ReviewRow label="PIN" value={property.pin} />
          {property.propertyType && <ReviewRow label="Type" value={getLabelByValue(PROPERTY_TYPE_OPTIONS, property.propertyType)} />}
        </ReviewCard>
        <ReviewCard title="Survey">
          <ReviewRow label="Survey Type" value={getLabelByValue(SURVEY_TYPE_OPTIONS, survey.surveyType)} />
          {survey.priority && <ReviewRow label="Priority" value={getLabelByValue(PRIORITY_RADIO_OPTIONS, survey.priority)} />}
          {survey.closingDate && <ReviewRow label="Closing Date" value={survey.closingDate} />}
          {survey.requestedDate && <ReviewRow label="Requested Date" value={survey.requestedDate} />}
          {survey.deliveryPreference && <ReviewRow label="Delivery" value={getLabelByValue(DELIVERY_PREFERENCE_OPTIONS, survey.deliveryPreference)} />}
        </ReviewCard>
        <ReviewCard title="On-site Contact">
          {onsite.onsiteContactFirstName && <ReviewRow label="Contact" value={`${onsite.onsiteContactFirstName ?? ""} ${onsite.onsiteContactLastName ?? ""}`} />}
          {onsite.onsiteContactPhone && <ReviewRow label="Phone" value={onsite.onsiteContactPhone} />}
          {onsite.lockedGates && <ReviewRow label="Locked Gates" value={getLabelByValue(LOCKED_GATES_OPTIONS, onsite.lockedGates)} />}
          {onsite.referralSource && <ReviewRow label="Referral" value={onsite.referralSource === "Other" ? onsite.referralSourceOther ?? "Other" : onsite.referralSource} />}
        </ReviewCard>
      </div>
    </div>
  );
}

function ReviewCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-zinc-50 rounded-lg p-4 border border-zinc-200">
      <h3 className="text-sm font-semibold text-zinc-600 uppercase tracking-wider mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between text-sm">
      <span className="text-zinc-500">{label}</span>
      <span className="text-zinc-900 font-medium text-right">{value}</span>
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────────────────

function StepProgressBar({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center justify-between mb-8">
      {STEPS.map((s, i) => {
        const Icon = s.icon;
        const isActive = i === currentStep;
        const isCompleted = i < currentStep;
        return (
          <div key={i} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  isCompleted
                    ? "bg-green-600 text-white"
                    : isActive
                      ? "bg-[#FF8401] text-white"
                      : "bg-zinc-200 text-zinc-500"
                }`}
              >
                {isCompleted ? <CheckCircle className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <span className={`text-xs mt-1 hidden sm:block ${isActive ? "text-[#FF8401] font-semibold" : "text-zinc-500"}`}>
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 ${i < currentStep ? "bg-green-600" : "bg-zinc-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function DirectOrderPage() {
  return (
    <Suspense>
      <DirectOrderContent />
    </Suspense>
  );
}

function DirectOrderContent() {
  const searchParams = useSearchParams();
  const resumeId = searchParams?.get("resume");

  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<FormState>({
    contact: {},
    property: { billingAddressSameAsService: true },
    survey: {},
    onsite: {},
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [creatingDraft, setCreatingDraft] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(!!resumeId);

  // ── Resume draft ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!resumeId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await api.get<{ data: Record<string, unknown> }>(
          `/api/order-requests/resume/${resumeId}`,
          { authRequired: false },
        );
        if (cancelled) return;
        const d = res.data.data ?? res.data;
        setDraftId(resumeId);
        setFormData({
          contact: {
            firstName: d.firstName as string ?? "",
            lastName: d.lastName as string ?? "",
            email: d.email as string ?? "",
            phone: d.phone as string ?? "",
            company: d.company as string ?? "",
            customerType: d.customerType as string ?? "",
          },
          property: {
            propertyAddressLine1: d.propertyAddressLine1 as string ?? "",
            propertyAddressLine2: d.propertyAddressLine2 as string ?? "",
            propertyCity: d.propertyCity as string ?? "",
            propertyState: d.propertyState as string ?? "",
            propertyZip: d.propertyZip as string ?? "",
            propertyCounty: d.propertyCounty as string ?? "",
            pin: d.pin as string ?? "",
            additionalPins: d.additionalPins as string[] ?? [],
            propertyType: d.propertyType as string ?? "",
            legalDescription: d.legalDescription as string ?? "",
            billingAddressSameAsService: d.billingAddressSameAsService as boolean ?? true,
            billingAddressLine1: d.billingAddressLine1 as string ?? "",
            billingCity: d.billingCity as string ?? "",
            billingState: d.billingState as string ?? "",
            billingZip: d.billingZip as string ?? "",
          },
          survey: {
            surveyType: d.surveyType as string ?? "",
            priority: (d.priority === "normal" || d.priority === "high") ? d.priority : undefined,
            closingDate: d.closingDate ? (d.closingDate as string).slice(0, 10) : "",
            requestedDate: d.requestedDate ? (d.requestedDate as string).slice(0, 10) : "",
            deliveryPreference: d.deliveryPreference as string ?? "",
          },
          onsite: {
            onsiteContactFirstName: d.onsiteContactFirstName as string ?? "",
            onsiteContactLastName: d.onsiteContactLastName as string ?? "",
            onsiteContactPhone: d.onsiteContactPhone as string ?? "",
            lockedGates: d.lockedGates as string ?? "",
            referralSource: d.referralSource as string ?? "",
          },
        });
        const lastStep = (d.lastCompletedStep as number) ?? 1;
        setStep(Math.min(lastStep, STEPS.length - 1));
      } catch {
        // ignore — start fresh
      } finally {
        if (!cancelled) setResumeLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [resumeId]);

  // ── Validation ───────────────────────────────────────────────────────────
  function validateStep(s: number): boolean {
    const schemas = [contactSchema, propertySchema, surveySchema, onsiteSchema];
    const keys: (keyof FormState)[] = ["contact", "property", "survey", "onsite"];
    if (s >= schemas.length) return true;

    const result = schemas[s]!.safeParse(formData[keys[s]!]);
    if (result.success) {
      setErrors({});
      return true;
    }
    const newErrors: Record<string, string> = {};
    result.error.issues.forEach((issue) => {
      const key = issue.path[0];
      if (key !== undefined) newErrors[String(key)] = issue.message;
    });
    setErrors(newErrors);
    return false;
  }

  // ── Draft creation ───────────────────────────────────────────────────────
  async function createDraft(): Promise<boolean> {
    if (draftId) return true;
    setCreatingDraft(true);
    try {
      const res = await api.post<{ data: { id: string; orderNumber: string } }>(
        "/api/order-requests/draft",
        formData.contact,
        { authRequired: false },
      );
      const id = res.data.data?.id ?? (res.data as unknown as { id: string }).id;
      setDraftId(id);
      return true;
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : "Failed to save progress. Please try again.",
      );
      return false;
    } finally {
      setCreatingDraft(false);
    }
  }

  // ── Navigation ───────────────────────────────────────────────────────────
  async function handleNext() {
    if (!validateStep(step)) return;
    if (step === 0) {
      const ok = await createDraft();
      if (!ok) return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── Final submit ─────────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!draftId) return;
    setSubmitting(true);
    setSubmitError(null);

    const referralSource =
      formData.onsite.referralSource === "Other"
        ? (formData.onsite.referralSourceOther ?? "Other")
        : formData.onsite.referralSource;

    try {
      const res = await api.put<{ data: { orderNumber: string } }>(
        `/api/order-requests/${draftId}/finalize`,
        {
          ...formData.property,
          ...formData.survey,
          onsiteContactFirstName: formData.onsite.onsiteContactFirstName,
          onsiteContactLastName: formData.onsite.onsiteContactLastName,
          onsiteContactPhone: formData.onsite.onsiteContactPhone,
          lockedGates: formData.onsite.lockedGates || undefined,
          referralSource: referralSource || undefined,
          additionalPins: (formData.property.additionalPins ?? []).filter(Boolean),
          propertyType: formData.property.propertyType || undefined,
          deliveryPreference: formData.survey.deliveryPreference || undefined,
          priority: formData.survey.priority || undefined,
          closingDate: formData.survey.closingDate || undefined,
          requestedDate: formData.survey.requestedDate || undefined,
        },
        { authRequired: false },
      );
      const num = res.data.data?.orderNumber ?? (res.data as unknown as { orderNumber: string }).orderNumber ?? "Submitted";
      setOrderNumber(num);
    } catch (err) {
      setSubmitError(
        err instanceof ApiClientError ? err.message : "Submission failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (resumeLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[#FF8401]" />
        <p className="text-sm text-zinc-500 mt-3">Loading your saved progress…</p>
      </div>
    );
  }

  // ── Success ──────────────────────────────────────────────────────────────
  if (orderNumber) {
    return (
      <div className="text-center py-12">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-5">
          <CheckCircle className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-900 mb-2">Order Submitted!</h1>
        <p className="text-zinc-500 mb-8 max-w-md mx-auto">
          Your order has been received. Our team will review it and reach out to confirm scheduling
          and payment details within 1–2 business days.
        </p>
        <div className="inline-block bg-orange-50 border border-orange-200 rounded-xl px-8 py-5">
          <p className="text-xs font-medium text-orange-700 uppercase tracking-wider mb-1">Order Number</p>
          <p className="text-3xl font-mono font-bold text-[#FF8401]">{orderNumber}</p>
        </div>
        <p className="mt-5 text-sm text-zinc-400">Save this order number for your records.</p>
      </div>
    );
  }

  // ── Form ─────────────────────────────────────────────────────────────────
  const patchContact = (u: Partial<ContactData>) => setFormData((f) => ({ ...f, contact: { ...f.contact, ...u } }));
  const patchProperty = (u: Partial<PropertyData>) => setFormData((f) => ({ ...f, property: { ...f.property, ...u } }));
  const patchSurvey = (u: Partial<SurveyData>) => setFormData((f) => ({ ...f, survey: { ...f.survey, ...u } }));
  const patchOnsite = (u: Partial<OnsiteData>) => setFormData((f) => ({ ...f, onsite: { ...f.onsite, ...u } }));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900">Place a Survey Order</h1>
        <p className="text-zinc-500 mt-1 text-sm">
          Fill out the details below and we&apos;ll get started on your survey right away.
        </p>
      </div>

      <StepProgressBar currentStep={step} />

      <div className="bg-card rounded-xl border border-border shadow-sm p-6 sm:p-8">
        {step === 0 && <ContactStep data={formData.contact} errors={errors} patch={patchContact} />}
        {step === 1 && <PropertyStep data={formData.property} errors={errors} patch={patchProperty} />}
        {step === 2 && <SurveyStep data={formData.survey} errors={errors} patch={patchSurvey} />}
        {step === 3 && <OnsiteStep data={formData.onsite} errors={errors} patch={patchOnsite} />}
        {step === 4 && <ReviewStep formData={formData} />}

        {submitError && (
          <div className="mt-5 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {submitError}
          </div>
        )}

        <div className="flex items-center justify-between mt-8 pt-5 border-t border-border">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={handleBack}>Back</Button>
          ) : (
            <div />
          )}
          {step < STEPS.length - 1 ? (
            <Button
              type="button"
              onClick={handleNext}
              disabled={creatingDraft}
              className="bg-[#FF8401] hover:bg-[#E67601] text-white min-w-[140px]"
            >
              {creatingDraft ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</>
              ) : (
                "Continue"
              )}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-[#FF8401] hover:bg-[#E67601] text-white min-w-[160px]"
            >
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting…</>
              ) : (
                "Submit Order"
              )}
            </Button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-zinc-400 mt-4">
        By submitting, you agree to be contacted by Pi Surveying regarding this order.
      </p>
    </div>
  );
}
