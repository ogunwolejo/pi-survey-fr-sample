"use client";

import { useState, useEffect } from "react";
import { Pencil } from "lucide-react";
import { api, ApiClientError } from "@/src/lib/api-client";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { Checkbox } from "@/src/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/src/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import {
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  US_STATES,
  type SelectOption,
} from "@/src/components/shared/form-constants";
import { PriorityRadioGroup } from "@/src/components/shared/PriorityRadioGroup";
import { Separator } from "@/src/components/ui/separator";
import {
  AddressAutocomplete,
  type ParsedAddress,
} from "@/src/components/shared/AddressAutocomplete";

interface QuoteData {
  id: string;
  surveyType?: string | null;
  propertyType?: string | null;
  customerType?: string | null;
  price?: number | null;
  paymentTerms?: string | null;
  internalNotes?: string | null;
  propertyAddressLine1?: string | null;
  propertyAddressLine2?: string | null;
  propertyCity?: string | null;
  propertyState?: string | null;
  propertyZip?: string | null;
  propertyCounty?: string | null;
  pin?: string | null;
  additionalPins?: string[];
  closingDate?: string | null;
  onsiteContactFirstName?: string | null;
  onsiteContactLastName?: string | null;
  onsiteContactPhone?: string | null;
  lockedGates?: string | null;
  deliveryPreference?: string | null;
  legalDescription?: string | null;
  estimatedTimeframe?: string | null;
  priority?: string | null;
  team?: string | null;
  referralSource?: string | null;
  billingAddressSameAsService?: boolean;
  billingAddressLine1?: string | null;
  billingAddressLine2?: string | null;
  billingCity?: string | null;
  billingState?: string | null;
  billingZip?: string | null;
}

interface QuoteEditModalProps {
  quote: QuoteData;
  onSaved: () => void;
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = "Select…",
}: {
  id: string;
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function QuoteEditModal({ quote, onSaved }: QuoteEditModalProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [surveyType, setSurveyType] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [price, setPrice] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [county, setCounty] = useState("");
  const [pin, setPin] = useState("");
  const [closingDate, setClosingDate] = useState("");
  const [onsiteFirstName, setOnsiteFirstName] = useState("");
  const [onsiteLastName, setOnsiteLastName] = useState("");
  const [onsitePhone, setOnsitePhone] = useState("");
  const [lockedGates, setLockedGates] = useState("");
  const [deliveryPreference, setDeliveryPreference] = useState("");
  const [legalDescription, setLegalDescription] = useState("");
  const [estimatedTimeframe, setEstimatedTimeframe] = useState("");
  const [priority, setPriority] = useState("");
  const [team, setTeam] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [billingSame, setBillingSame] = useState(true);
  const [billingLine1, setBillingLine1] = useState("");
  const [billingLine2, setBillingLine2] = useState("");
  const [billingCity, setBillingCity] = useState("");
  const [billingState, setBillingState] = useState("");
  const [billingZip, setBillingZip] = useState("");

  useEffect(() => {
    if (!open) return;
    setSurveyType(quote.surveyType ?? "");
    setPropertyType(quote.propertyType ?? "");
    setCustomerType(quote.customerType ?? "");
    setPrice(quote.price != null ? String(quote.price) : "");
    setPaymentTerms(quote.paymentTerms ?? "");
    setInternalNotes(quote.internalNotes ?? "");
    setAddressLine1(quote.propertyAddressLine1 ?? "");
    setAddressLine2(quote.propertyAddressLine2 ?? "");
    setCity(quote.propertyCity ?? "");
    setState(quote.propertyState ?? "");
    setZip(quote.propertyZip ?? "");
    setCounty(quote.propertyCounty ?? "");
    setPin(quote.pin ?? "");
    setClosingDate(quote.closingDate ? new Date(quote.closingDate).toISOString().split("T")[0] ?? "" : "");
    setOnsiteFirstName(quote.onsiteContactFirstName ?? "");
    setOnsiteLastName(quote.onsiteContactLastName ?? "");
    setOnsitePhone(quote.onsiteContactPhone ?? "");
    setLockedGates(quote.lockedGates ?? "");
    setDeliveryPreference(quote.deliveryPreference ?? "");
    setLegalDescription(quote.legalDescription ?? "");
    setEstimatedTimeframe(quote.estimatedTimeframe ?? "");
    setPriority(quote.priority ?? "normal");
    setTeam(quote.team ?? "residential");
    setReferralSource(quote.referralSource ?? "");
    setBillingSame(quote.billingAddressSameAsService ?? true);
    setBillingLine1(quote.billingAddressLine1 ?? "");
    setBillingLine2(quote.billingAddressLine2 ?? "");
    setBillingCity(quote.billingCity ?? "");
    setBillingState(quote.billingState ?? "");
    setBillingZip(quote.billingZip ?? "");
  }, [open, quote]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.put(`/api/quotes/${quote.id}`, {
        surveyType: surveyType || undefined,
        propertyType: propertyType || null,
        customerType: customerType || null,
        price: price ? Number(price) : undefined,
        paymentTerms: paymentTerms || undefined,
        internalNotes: internalNotes || null,
        propertyAddressLine1: addressLine1 || undefined,
        propertyAddressLine2: addressLine2 || null,
        propertyCity: city || undefined,
        propertyState: state || undefined,
        propertyZip: zip || undefined,
        propertyCounty: county || undefined,
        pin: pin || undefined,
        closingDate: closingDate ? new Date(closingDate).toISOString() : null,
        onsiteContactFirstName: onsiteFirstName || null,
        onsiteContactLastName: onsiteLastName || null,
        onsiteContactPhone: onsitePhone || null,
        lockedGates: lockedGates || null,
        deliveryPreference: deliveryPreference || null,
        legalDescription: legalDescription || null,
        estimatedTimeframe: estimatedTimeframe || null,
        priority: priority || undefined,
        team: team || undefined,
        referralSource: referralSource || null,
        billingAddressSameAsService: billingSame,
        ...(!billingSame
          ? {
              billingAddressLine1: billingLine1 || undefined,
              billingAddressLine2: billingLine2 || null,
              billingCity: billingCity || undefined,
              billingState: billingState || undefined,
              billingZip: billingZip || undefined,
            }
          : {}),
      });
      setOpen(false);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="h-3.5 w-3.5 mr-1.5" />
          Edit Quote
        </Button>
      </DialogTrigger>
      <DialogContent className="!max-w-[60vw] !w-[60vw] max-h-[90vh] overflow-y-auto [&>*]:min-w-0" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Edit Quote Details</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Survey & Pricing */}
          <section>
            <h3 className="text-sm font-medium text-foreground mb-3">Survey & Pricing</h3>
            <div className="grid grid-cols-2 gap-4">
              <SelectField id="edit-surveyType" label="Survey Type" value={surveyType} options={SURVEY_TYPE_OPTIONS} onChange={setSurveyType} />
              <SelectField id="edit-propertyType" label="Property Type" value={propertyType} options={PROPERTY_TYPE_OPTIONS} onChange={setPropertyType} />
              <SelectField id="edit-customerType" label="Customer Type" value={customerType} options={QUOTE_CUSTOMER_TYPE_OPTIONS} onChange={setCustomerType} />
              <div className="space-y-2">
                <Label htmlFor="edit-price">Price ($)</Label>
                <Input id="edit-price" type="number" step="0.01" placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
              <SelectField id="edit-paymentTerms" label="Payment Terms" value={paymentTerms} options={PAYMENT_TERMS_OPTIONS} onChange={setPaymentTerms} />
              <div className="space-y-2">
                <Label htmlFor="edit-closingDate">Closing Date</Label>
                <Input id="edit-closingDate" type="date" value={closingDate} onChange={(e) => setClosingDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-timeframe">Est. Timeframe</Label>
                <Input id="edit-timeframe" placeholder="e.g. 5-7 business days" value={estimatedTimeframe} onChange={(e) => setEstimatedTimeframe(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <PriorityRadioGroup
                  value={priority}
                  onChange={setPriority}
                />
              </div>
              <SelectField id="edit-team" label="Team" value={team} options={TEAM_OPTIONS} onChange={setTeam} />
            </div>
          </section>

          <Separator />

          {/* Property Address */}
          <section>
            <h3 className="text-sm font-medium text-foreground mb-3">Property Address</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-addr1">Address Line 1</Label>
                <AddressAutocomplete
                  id="edit-addr1"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  onPlaceSelect={(addr: ParsedAddress) => {
                    setAddressLine1(addr.street);
                    setCity(addr.city);
                    setState(addr.state);
                    setZip(addr.zip);
                    if (addr.county) setCounty(addr.county);
                  }}
                  placeholder="Start typing an address…"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-addr2">Address Line 2</Label>
                <Input id="edit-addr2" value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-city">City</Label>
                <Input id="edit-city" value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-state">State</Label>
                <Select value={state} onValueChange={setState}>
                  <SelectTrigger id="edit-state"><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>{US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-zip">ZIP Code</Label>
                <Input id="edit-zip" value={zip} onChange={(e) => setZip(e.target.value)} />
              </div>
              <SelectField id="edit-county" label="County" value={county} options={COUNTY_OPTIONS} onChange={setCounty} />
              <div className="space-y-2">
                <Label htmlFor="edit-pin">PIN</Label>
                <Input id="edit-pin" value={pin} onChange={(e) => setPin(e.target.value)} />
              </div>
            </div>
          </section>

          <Separator />

          {/* Onsite Contact & Access */}
          <section>
            <h3 className="text-sm font-medium text-foreground mb-3">Onsite Contact & Access</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-onsiteFirst">First Name</Label>
                <Input id="edit-onsiteFirst" value={onsiteFirstName} onChange={(e) => setOnsiteFirstName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-onsiteLast">Last Name</Label>
                <Input id="edit-onsiteLast" value={onsiteLastName} onChange={(e) => setOnsiteLastName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-onsitePhone">Phone</Label>
                <Input id="edit-onsitePhone" value={onsitePhone} onChange={(e) => setOnsitePhone(e.target.value)} />
              </div>
              <SelectField id="edit-lockedGates" label="Locked Gates" value={lockedGates} options={LOCKED_GATES_OPTIONS} onChange={setLockedGates} />
              <SelectField id="edit-delivery" label="Delivery Preference" value={deliveryPreference} options={DELIVERY_PREFERENCE_OPTIONS} onChange={setDeliveryPreference} />
            </div>
          </section>

          <Separator />

          {/* Billing Address */}
          <section>
            <h3 className="text-sm font-medium text-foreground mb-3">Billing Address</h3>
            <div className="flex items-center gap-2 mb-4">
              <Checkbox
                id="edit-billingSame"
                checked={billingSame}
                onCheckedChange={(checked) => setBillingSame(checked === true)}
              />
              <Label htmlFor="edit-billingSame" className="text-sm cursor-pointer">Same as service address</Label>
            </div>
            {!billingSame && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="edit-billingLine1">Address Line 1</Label>
                  <AddressAutocomplete
                    id="edit-billingLine1"
                    value={billingLine1}
                    onChange={(e) => setBillingLine1(e.target.value)}
                    onPlaceSelect={(addr: ParsedAddress) => {
                      setBillingLine1(addr.street);
                      setBillingCity(addr.city);
                      setBillingState(addr.state);
                      setBillingZip(addr.zip);
                    }}
                    placeholder="Start typing an address…"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="edit-billingLine2">Address Line 2</Label>
                  <Input id="edit-billingLine2" value={billingLine2} onChange={(e) => setBillingLine2(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-billingCity">City</Label>
                  <Input id="edit-billingCity" value={billingCity} onChange={(e) => setBillingCity(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-billingState">State</Label>
                  <Select value={billingState} onValueChange={setBillingState}>
                    <SelectTrigger id="edit-billingState"><SelectValue placeholder="Select…" /></SelectTrigger>
                    <SelectContent>{US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-billingZip">ZIP Code</Label>
                  <Input id="edit-billingZip" value={billingZip} onChange={(e) => setBillingZip(e.target.value)} />
                </div>
              </div>
            )}
          </section>

          <Separator />

          {/* Notes & Other */}
          <section>
            <h3 className="text-sm font-medium text-foreground mb-3">Notes & Other</h3>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-legal">Legal Description</Label>
                <Textarea id="edit-legal" rows={2} value={legalDescription} onChange={(e) => setLegalDescription(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-referral">Referral Source</Label>
                <Input id="edit-referral" value={referralSource} onChange={(e) => setReferralSource(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Internal Notes</Label>
                <Textarea id="edit-notes" rows={4} placeholder="Internal notes about this quote…" value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
              </div>
            </div>
          </section>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={saving}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
