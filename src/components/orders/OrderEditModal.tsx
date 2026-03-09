"use client";

import { useState, useEffect } from "react";
import { Loader2, Pencil } from "lucide-react";

import { api, ApiClientError } from "@/src/lib/api-client";
import {
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  CLIENT_CUSTOMER_TYPE_OPTIONS,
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
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/src/components/ui/dialog";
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
import { Separator } from "@/src/components/ui/separator";

interface OrderData {
  id: string;
  surveyType: string;
  propertyType?: string;
  price: number;
  paymentTerms: string;
  team: string;
  priority: string;
  propertyAddressLine1: string;
  propertyAddressLine2?: string;
  propertyCity: string;
  propertyState: string;
  propertyZip: string;
  propertyCounty: string;
  pin: string;
  additionalPins: string[];
  closingDate?: string;
  requestedDate?: string;
  onsiteContactFirstName?: string;
  onsiteContactLastName?: string;
  onsiteContactPhone?: string;
  lockedGates?: string;
  deliveryPreference?: string;
  legalDescription?: string;
  referralSource?: string;
  internalNotes?: string;
  client: {
    customerType?: string;
  };
}

interface OrderEditModalProps {
  order: OrderData;
  onSaved: () => void;
}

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

function toDateInputValue(date?: string | null): string {
  if (!date) return "";
  try {
    return new Date(date).toISOString().split("T")[0] ?? "";
  } catch {
    return "";
  }
}

export function OrderEditModal({ order, onSaved }: OrderEditModalProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [surveyType, setSurveyType] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [price, setPrice] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [team, setTeam] = useState("");
  const [priority, setPriority] = useState("");

  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [county, setCounty] = useState("");
  const [pin, setPin] = useState("");
  const [additionalPins, setAdditionalPins] = useState("");

  const [closingDate, setClosingDate] = useState("");
  const [requestedDate, setRequestedDate] = useState("");
  const [onsiteFirstName, setOnsiteFirstName] = useState("");
  const [onsiteLastName, setOnsiteLastName] = useState("");
  const [onsitePhone, setOnsitePhone] = useState("");
  const [lockedGates, setLockedGates] = useState("");
  const [deliveryPreference, setDeliveryPreference] = useState("");
  const [legalDescription, setLegalDescription] = useState("");
  const [referralSource, setReferralSource] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setSurveyType(order.surveyType ?? "");
    setPropertyType(order.propertyType ?? "");
    setCustomerType(order.client.customerType ?? "");
    setPrice(order.price != null ? String(order.price) : "");
    setPaymentTerms(order.paymentTerms ?? "");
    setTeam(order.team ?? "residential");
    setPriority(order.priority ?? "normal");
    setAddressLine1(order.propertyAddressLine1 ?? "");
    setAddressLine2(order.propertyAddressLine2 ?? "");
    setCity(order.propertyCity ?? "");
    setState(order.propertyState ?? "");
    setZip(order.propertyZip ?? "");
    setCounty(order.propertyCounty ?? "");
    setPin(order.pin ?? "");
    setAdditionalPins((order.additionalPins ?? []).join(", "));
    setClosingDate(toDateInputValue(order.closingDate));
    setRequestedDate(toDateInputValue(order.requestedDate));
    setOnsiteFirstName(order.onsiteContactFirstName ?? "");
    setOnsiteLastName(order.onsiteContactLastName ?? "");
    setOnsitePhone(order.onsiteContactPhone ?? "");
    setLockedGates(order.lockedGates ?? "");
    setDeliveryPreference(order.deliveryPreference ?? "");
    setLegalDescription(order.legalDescription ?? "");
    setReferralSource(order.referralSource ?? "");
    setInternalNotes(order.internalNotes ?? "");
  }, [open, order]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!surveyType) errors.surveyType = "Survey type is required";
    if (!team) errors.team = "Team is required";
    if (!addressLine1.trim()) errors.addressLine1 = "Address is required";
    if (!city.trim()) errors.city = "City is required";
    if (!state) errors.state = "State is required";
    if (!zip.trim()) errors.zip = "ZIP code is required";
    if (!county) errors.county = "County is required";
    if (!pin.trim()) errors.pin = "PIN is required";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    setError(null);
    try {
      await api.put(`/api/orders/${order.id}`, {
        surveyType,
        propertyType: propertyType || undefined,
        customerType: customerType || undefined,
        price: price ? Number(price) : undefined,
        paymentTerms: paymentTerms || undefined,
        team,
        priority: priority || undefined,
        propertyAddressLine1: addressLine1,
        propertyAddressLine2: addressLine2 || null,
        propertyCity: city,
        propertyState: state,
        propertyZip: zip,
        propertyCounty: county,
        pin,
        additionalPins: additionalPins
          ? additionalPins.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        closingDate: closingDate ? new Date(closingDate).toISOString() : null,
        requestedDate: requestedDate ? new Date(requestedDate).toISOString() : null,
        onsiteContactFirstName: onsiteFirstName || null,
        onsiteContactLastName: onsiteLastName || null,
        onsiteContactPhone: onsitePhone || null,
        lockedGates: lockedGates || null,
        deliveryPreference: deliveryPreference || null,
        legalDescription: legalDescription || null,
        referralSource: referralSource || null,
        internalNotes: internalNotes || null,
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
          Edit Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-0" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="px-6 pt-6">
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            Edit Order
          </DialogTitle>
        </DialogHeader>

        <div className="px-6 pb-6 space-y-6">
          {/* Survey & Pricing */}
          <div className="space-y-4">
            <SectionHeading>Survey & Pricing</SectionHeading>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Survey Type *" error={fieldErrors.surveyType}>
                <Select value={surveyType} onValueChange={setSurveyType}>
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
              <FormField label="Property Type">
                <Select value={propertyType} onValueChange={setPropertyType}>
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
              <FormField label="Customer Type">
                <Select value={customerType} onValueChange={setCustomerType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {CLIENT_CUSTOMER_TYPE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Price ($)">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </FormField>
              <FormField label="Payment Terms">
                <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select terms" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_TERMS_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Team *" error={fieldErrors.team}>
                <Select value={team} onValueChange={setTeam}>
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
              <FormField label="Priority">
                <PriorityRadioGroup
                  value={priority}
                  onChange={setPriority}
                />
              </FormField>
              <FormField label="Delivery Preference">
                <Select value={deliveryPreference} onValueChange={setDeliveryPreference}>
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
              <FormField label="Closing Date">
                <Input
                  type="date"
                  value={closingDate}
                  onChange={(e) => setClosingDate(e.target.value)}
                />
              </FormField>
              <FormField label="Requested Date">
                <Input
                  type="date"
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                />
              </FormField>
            </div>
          </div>

          <Separator />

          {/* Property Address */}
          <div className="space-y-4">
            <SectionHeading>Property Address</SectionHeading>
            <FormField label="Address Line 1 *" error={fieldErrors.addressLine1}>
              <AddressAutocomplete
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
            </FormField>
            <FormField label="Address Line 2">
              <Input
                value={addressLine2}
                onChange={(e) => setAddressLine2(e.target.value)}
                placeholder="Apt, Suite, etc."
              />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="City *" error={fieldErrors.city}>
                <Input value={city} onChange={(e) => setCity(e.target.value)} />
              </FormField>
              <FormField label="State *" error={fieldErrors.state}>
                <Select value={state} onValueChange={setState}>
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
              <FormField label="ZIP Code *" error={fieldErrors.zip}>
                <Input value={zip} onChange={(e) => setZip(e.target.value)} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="County *" error={fieldErrors.county}>
                <Select value={county} onValueChange={setCounty}>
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
              <FormField label="PIN *" error={fieldErrors.pin}>
                <Input value={pin} onChange={(e) => setPin(e.target.value)} />
              </FormField>
            </div>
            <FormField label="Additional PINs">
              <Input
                value={additionalPins}
                onChange={(e) => setAdditionalPins(e.target.value)}
                placeholder="Comma-separated additional PINs"
              />
            </FormField>
          </div>

          <Separator />

          {/* Onsite Contact */}
          <div className="space-y-4">
            <SectionHeading>On-Site Contact & Access</SectionHeading>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="First Name">
                <Input value={onsiteFirstName} onChange={(e) => setOnsiteFirstName(e.target.value)} />
              </FormField>
              <FormField label="Last Name">
                <Input value={onsiteLastName} onChange={(e) => setOnsiteLastName(e.target.value)} />
              </FormField>
              <FormField label="Phone">
                <Input type="tel" value={onsitePhone} onChange={(e) => setOnsitePhone(e.target.value)} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Locked Gates?">
                <Select value={lockedGates} onValueChange={setLockedGates}>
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
              <FormField label="Referral Source">
                <Select value={referralSource} onValueChange={setReferralSource}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {REFERRAL_SOURCE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>
          </div>

          <Separator />

          {/* Notes */}
          <div className="space-y-4">
            <SectionHeading>Notes</SectionHeading>
            <FormField label="Legal Description">
              <Textarea
                rows={2}
                value={legalDescription}
                onChange={(e) => setLegalDescription(e.target.value)}
                placeholder="Legal property description"
              />
            </FormField>
            <FormField label="Internal Notes">
              <Textarea
                rows={4}
                placeholder="Internal notes about this order…"
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
            </FormField>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter className="px-6 pb-6">
          <DialogClose asChild>
            <Button variant="outline" disabled={saving}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
