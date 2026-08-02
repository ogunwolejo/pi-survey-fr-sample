"use client";

import { formatDistanceToNow, format } from "date-fns";
import { Settings } from "lucide-react";
import { LOT_SHAPE_OPTIONS } from "@/src/enums/lot-shape";
import { DRIVEWAY_TYPE_OPTIONS } from "@/src/enums/driveway-type";
import { WATER_FEATURES_OPTIONS } from "@/src/enums/water-features";
import { VEGETATION_DENSITY_OPTIONS } from "@/src/enums/vegetation-density";
import { SUBDIVISION_STATUS_OPTIONS } from "@/src/enums/subdivision-status";
import {
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  PRIORITY_OPTIONS_ALL,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
} from "@/src/components/shared/form-constants";

const FIELD_LABELS: Record<string, string> = {
  lotSizeAcres: "Lot Size (Acres)",
  lotShape: "Lot Shape",
  drivewayType: "Driveway Type",
  waterFeatures: "Water Features",
  vegetationDensity: "Vegetation Density",
  subdivisionStatus: "Subdivision Status",
  structuresOnProperty: "Structures on Property",
  structuresOther: "Structures — Other Notes",
  accessIssues: "Access Issues",
  status: "Status",
  price: "Price",
  surveyType: "Survey Type",
  propertyType: "Property Type",
  customerType: "Customer Type",
  propertyCountry: "Country",
  priority: "Priority",
  team: "Team",
  paymentTerms: "Payment Terms",
  deliveryPreference: "Delivery Preference",
  lockedGates: "Locked Gates",
  rushFeeApplied: "Rush Fee Applied",
  rushFeeWaived: "Rush Fee Waived",
  altaTableASelections: "ALTA Table A Selections",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  new: "New",
  pending_review: "Pending Review",
  quoted: "Quoted",
  sent: "Sent",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};

const ALL_ENUM_OPTIONS: readonly (readonly { value: string; label: string }[])[] = [
  LOT_SHAPE_OPTIONS,
  DRIVEWAY_TYPE_OPTIONS,
  WATER_FEATURES_OPTIONS,
  VEGETATION_DENSITY_OPTIONS,
  SUBDIVISION_STATUS_OPTIONS,
  SURVEY_TYPE_OPTIONS,
  COUNTY_OPTIONS,
  QUOTE_CUSTOMER_TYPE_OPTIONS,
  PROPERTY_TYPE_OPTIONS,
  DELIVERY_PREFERENCE_OPTIONS,
  PRIORITY_OPTIONS_ALL,
  LOCKED_GATES_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  TEAM_OPTIONS,
];

function humanFieldName(field: string): string {
  return FIELD_LABELS[field] ?? field.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).trim();
}

function humanEnumValue(raw: string): string {
  if (STATUS_LABELS[raw]) return STATUS_LABELS[raw]!;
  for (const opts of ALL_ENUM_OPTIONS) {
    const match = opts.find((o) => o.value === raw);
    if (match) return match.label;
  }
  return raw;
}

function humanizeContent(content: string): string {
  return content
    .replace(
      /:\s*([\w,\s]+)$/,
      (_, fieldList: string) => {
        const fields = fieldList.split(",").map((f) => f.trim()).filter(Boolean);
        const hasLabel = fields.some((f) => FIELD_LABELS[f]);
        if (!hasLabel) return `: ${fieldList}`;
        return `: ${fields.map(humanFieldName).join(", ")}`;
      },
    )
    .replace(
      /from\s+(\S+)\s+to\s+(\S+)/i,
      (_, from: string, to: string) => `from ${humanEnumValue(from)} to ${humanEnumValue(to)}`,
    );
}

interface ActivityEntry {
  id: string;
  eventType: string;
  content: string;
  metadata?: {
    mentions?: Array<{ userId: string; name: string; offset: number; length: number }>;
    fromStatus?: string;
    toStatus?: string;
  } | null;
  userId: string | null;
  user?: { id: string; name: string; image?: string | null } | null;
  createdAt: string;
}

interface ActivityMessageProps {
  entry: ActivityEntry;
  currentUserId?: string;
}

function getUserInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function ActivityMessage({ entry, currentUserId }: ActivityMessageProps) {
  const isSystem = entry.eventType !== "message";
  const isOwnMessage = entry.userId === currentUserId;

  if (isSystem) {
    return (
      <div className="flex flex-col items-center gap-0.5 py-1.5">
        <div className="flex items-center gap-2 w-full">
          <div className="h-px flex-1 bg-border" />
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Settings className="h-3 w-3 shrink-0" />
            <span>{humanizeContent(entry.content)}</span>
          </div>
          <div className="h-px flex-1 bg-border" />
        </div>
        <span
          className="text-[10px] text-muted-foreground/60"
          title={format(new Date(entry.createdAt), "PPpp")}
        >
          {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 ${isOwnMessage ? "flex-row-reverse" : ""}`}>
      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-semibold text-primary">
        {entry.user ? getUserInitials(entry.user.name) : "?"}
      </div>
      <div
        className={`max-w-[80%] space-y-0.5 ${isOwnMessage ? "items-end" : "items-start"} flex flex-col`}
      >
        <span className="text-xs font-medium">{entry.user?.name ?? "Unknown"}</span>
        <div
          className={`rounded-xl px-3 py-2 text-sm ${
            isOwnMessage
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : "bg-muted rounded-tl-sm"
          }`}
        >
          {entry.content}
        </div>
        <span
          className="text-[10px] text-muted-foreground/60"
          title={format(new Date(entry.createdAt), "PPpp")}
        >
          {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
        </span>
      </div>
    </div>
  );
}
