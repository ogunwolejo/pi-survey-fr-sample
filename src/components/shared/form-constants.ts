// ── Shared form option constants ──────────────────────────────────────────────
// Each option has a `value` (backend enum / stored value) and `label` (display)
// All three forms (public quote, public order, portal modal) share these.

export interface SelectOption {
  value: string;
  label: string;
}

// Survey types — value matches SurveyType enum in backend/prisma/schema.prisma
export const SURVEY_TYPE_OPTIONS: SelectOption[] = [
  { value: "boundary", label: "Boundary Survey" },
  { value: "alta", label: "ALTA/NSPS Land Title Survey" },
  { value: "condominium", label: "Condominium Survey" },
  { value: "topography", label: "Topographic Survey" },
  { value: "other", label: "Other" },
];

// County — value matches County enum in backend/prisma/schema.prisma
export const COUNTY_OPTIONS: SelectOption[] = [
  { value: "cook", label: "Cook" },
  { value: "dupage", label: "DuPage" },
  { value: "will", label: "Will" },
  { value: "kane", label: "Kane" },
  { value: "lake", label: "Lake" },
  { value: "mchenry", label: "McHenry" },
  { value: "kendall", label: "Kendall" },
  { value: "dekalb", label: "DeKalb" },
  { value: "kankakee", label: "Kankakee" },
  { value: "iroquois", label: "Iroquois" },
  { value: "lasalle", label: "LaSalle" },
  { value: "grundy", label: "Grundy" },
];

// Customer type — value matches QuoteCustomerType enum in backend/prisma/schema.prisma
// Used by quote forms
export const CUSTOMER_TYPE_OPTIONS: SelectOption[] = [
  { value: "attorney_law_office", label: "Attorney/Law Office" },
  { value: "individual_homeowner", label: "Individual/Homeowner" },
  { value: "realtor", label: "Realtor" },
  { value: "title_company", label: "Title Company" },
  { value: "engineering_construction", label: "Engineering/Construction Firm" },
  { value: "architecture_firm", label: "Architecture Firm" },
  { value: "government_municipality", label: "Government/Municipality" },
  { value: "other", label: "Other" },
];

/** @deprecated Use CUSTOMER_TYPE_OPTIONS instead */
export const QUOTE_CUSTOMER_TYPE_OPTIONS = CUSTOMER_TYPE_OPTIONS;

// Client customer type — value matches CustomerType enum in backend/prisma/schema.prisma
// Used by order edit (updates the Client model, not Quote)
export const CLIENT_CUSTOMER_TYPE_OPTIONS: SelectOption[] = [
  { value: "homeowner", label: "Homeowner" },
  { value: "attorney", label: "Attorney" },
  { value: "title_company", label: "Title Company" },
  { value: "other", label: "Other" },
];

// Property types — value matches PropertyType enum in backend/prisma/schema.prisma
export const PROPERTY_TYPE_OPTIONS: SelectOption[] = [
  { value: "sfr", label: "Single Family Residence (Not Townhome)" },
  { value: "sfr_townhome", label: "Single Family Residence (Townhome)" },
  { value: "apartment", label: "Apartment (Multi-Unit) Building" },
  { value: "commercial", label: "Commercial/Industrial Building" },
  { value: "vacant_land", label: "Vacant Land" },
  { value: "farm", label: "Farm" },
  { value: "other", label: "Other" },
];

// Delivery preference — value matches DeliveryPreference enum in backend/prisma/schema.prisma
export const DELIVERY_PREFERENCE_OPTIONS: SelectOption[] = [
  { value: "pdf_only", label: "PDF Only (email delivery)" },
  { value: "pdf_usps", label: "PDF + USPS Mail" },
  { value: "pdf_fedex", label: "PDF + FedEx" },
];

// Priority radio options — two choices with descriptive subtitles shown to users
// Value matches Priority enum in backend/prisma/schema.prisma
export interface PriorityRadioOption {
  value: "normal" | "high";
  label: string;
  description: string;
}

export const PRIORITY_RADIO_OPTIONS: PriorityRadioOption[] = [
  {
    value: "normal",
    label: "Normal",
    description: "Standard turnaround time of 3 weeks or more",
  },
  {
    value: "high",
    label: "High/Rush",
    description: "Expedited service — completed within 1 week",
  },
];

/** @deprecated Use PRIORITY_RADIO_OPTIONS instead */
export const PRIORITY_OPTIONS_PUBLIC: SelectOption[] = [
  { value: "normal", label: "Normal" },
  { value: "high", label: "Rush" },
  { value: "urgent", label: "Urgent" },
];

/** @deprecated Use PRIORITY_RADIO_OPTIONS instead */
export const PRIORITY_OPTIONS_ALL: SelectOption[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High / Rush" },
  { value: "urgent", label: "Urgent" },
];

// Locked gates — value matches LockedGates enum in backend/prisma/schema.prisma
export const LOCKED_GATES_OPTIONS: SelectOption[] = [
  { value: "yes", label: "Yes — property has locked gates" },
  { value: "no", label: "No — no locked gates" },
  { value: "na", label: "N/A" },
];

// Referral source — stored as string on backend (String? column)
export const REFERRAL_SOURCE_OPTIONS: SelectOption[] = [
  { value: "Google Search", label: "Google Search" },
  { value: "Title Company Referral", label: "Title Company Referral" },
  { value: "Real Estate Agent Referral", label: "Real Estate Agent Referral" },
  { value: "Builder / Contractor Referral", label: "Builder / Contractor Referral" },
  { value: "Previous Client / Repeat Customer", label: "Previous Client / Repeat Customer" },
  { value: "Social Media", label: "Social Media" },
  { value: "Word of Mouth", label: "Word of Mouth" },
  { value: "Other", label: "Other (please specify)" },
];

// Payment terms — value matches PaymentTerms enum in backend/prisma/schema.prisma
export const PAYMENT_TERMS_OPTIONS: SelectOption[] = [
  { value: "pre_pay", label: "Pre-pay (full payment upfront)" },
  { value: "fifty_fifty", label: "50/50 (half upfront, half on delivery)" },
  { value: "full_with_discount", label: "Full with Discount" },
  { value: "post_closing", label: "After Completion of Work" },
];

// Team options
export const TEAM_OPTIONS: SelectOption[] = [
  { value: "residential", label: "Residential" },
  { value: "public", label: "Public / Municipal" },
];

// US States list (kept for address forms)
export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
] as const;

// Utility: map a stored enum value to its human-readable label.
// Returns fallback (default "—") when value is null, undefined, or has no matching option.
export function getLabelByValue(
  options: readonly SelectOption[],
  value: string | null | undefined,
  fallback = "—"
): string {
  if (value == null) return fallback;
  const match = options.find((o) => o.value === value);
  return match ? match.label : fallback;
}
