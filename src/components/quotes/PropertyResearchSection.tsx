"use client";

import { useState, useEffect, useMemo } from "react";
import { CheckCircle2, Lock, Pencil, Calculator, DollarSign, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import { api, ApiClientError } from "@/src/lib/api-client";
import { QuoteStatus } from "@/src/enums/quote-status";
import { OrderStatus } from "@/src/enums/order-status";
import { Label } from "@/src/components/ui/label";
import { Input } from "@/src/components/ui/input";
import { Textarea } from "@/src/components/ui/textarea";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Separator } from "@/src/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { LOT_SHAPE_OPTIONS } from "@/src/enums/lot-shape";
import { DRIVEWAY_TYPE_OPTIONS } from "@/src/enums/driveway-type";
import { WATER_FEATURES_OPTIONS } from "@/src/enums/water-features";
import { VEGETATION_DENSITY_OPTIONS } from "@/src/enums/vegetation-density";
import { SUBDIVISION_STATUS_OPTIONS } from "@/src/enums/subdivision-status";

const STRUCTURES_CHECKLIST = [
  { value: "pool", label: "Pool" },
  { value: "walkway", label: "Walkway" },
  { value: "concrete_features", label: "Concrete Features" },
  { value: "garage", label: "Garage" },
  { value: "additional_buildings", label: "Additional Buildings" },
] as const;

const COUNTY_PRICING: Record<string, number> = {
  cook: 595, dupage: 595, lake: 595,
  will: 495, kane: 495, mchenry: 495, kendall: 495,
  dekalb: 495, kankakee: 495, iroquois: 495, lasalle: 495, grundy: 495,
};

// ─── Enum label lookups ─────────────────────────────────────────────────────

const LABEL_MAP: Record<string, string> = {
  irregular: "Irregular",
  many_sided: "Many-Sided",
  curved_boundary: "Curved Boundary",
  u_shaped_horseshoe: "U-Shaped / Horseshoe",
  long_curved: "Long / Curved",
  pond_within_lot: "Pond Within Lot",
  boundary_water: "Boundary Water",
  moderate: "Moderate",
  dense_obstructive: "Dense / Obstructive",
  metes_and_bounds: "Metes & Bounds",
};

// ─── Types ──────────────────────────────────────────────────────────────────

interface PriceLineItem {
  key: string;
  label: string;
  amount: number;
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (v: string) => void;
  disabled?: boolean;
}

function SelectField({ id, label, value, options, onChange, disabled }: SelectFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id}>
          <SelectValue placeholder="Select…" />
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

// ─── Editable price row ─────────────────────────────────────────────────────

function PriceRow({
  label,
  amount,
  onChange,
  disabled,
  variant = "adjustment",
}: {
  label: string;
  amount: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  variant?: "base" | "adjustment" | "rush";
}) {
  const colorClass =
    variant === "rush"
      ? "text-red-600 dark:text-red-400"
      : variant === "adjustment"
        ? "text-amber-600 dark:text-amber-400"
        : "text-foreground";

  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span className="text-sm text-muted-foreground flex-1 min-w-0 truncate">{label}</span>
      <div className="flex items-center gap-1 shrink-0">
        {variant !== "base" && <span className={`text-sm font-mono ${colorClass}`}>+</span>}
        <span className="text-sm text-muted-foreground">$</span>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="w-[100px] h-8 text-right font-mono text-sm"
        />
      </div>
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

interface SavedBreakdown {
  basePrice: number;
  lineItems: { key: string; label: string; amount: number }[];
  rushFee: number;
  totalPrice: number;
}

const ORDER_EDITABLE_STATUSES: Set<string> = new Set([
  OrderStatus.DRAFT,
  OrderStatus.NEW,
  OrderStatus.PENDING_REVIEW,
  OrderStatus.PENDING_CONTRACT,
  OrderStatus.PENDING_PAYMENT,
  OrderStatus.RESEARCH_QUEUED,
  OrderStatus.RESEARCH_IN_PROGRESS,
  OrderStatus.RESEARCH_COMPLETE,
]);

interface PropertyResearchSectionProps {
  entityType: "quote" | "order";
  entityId: string;
  status?: string;
  currentPrice?: number;
  priority?: string;
  rushFeeApplied?: boolean;
  initialData: {
    lotSizeAcres?: number | null;
    lotShape?: string | null;
    drivewayType?: string | null;
    waterFeatures?: string | null;
    vegetationDensity?: string | null;
    subdivisionStatus?: string | null;
    structuresOnProperty?: string[];
    structuresOther?: string | null;
    accessIssues?: string | null;
  };
  county?: string | null;
  savedBreakdown?: SavedBreakdown;
  onSaved?: () => void;
  locked?: boolean;
}

export function PropertyResearchSection({
  entityType,
  entityId,
  status,
  currentPrice,
  priority,
  rushFeeApplied,
  initialData,
  county,
  savedBreakdown,
  onSaved,
  locked = false,
}: PropertyResearchSectionProps) {
  const [orderEditMode, setOrderEditMode] = useState(false);

  const statusEditable =
    entityType === "quote"
      ? status === QuoteStatus.PENDING_REVIEW
      : ORDER_EDITABLE_STATUSES.has(status ?? "");

  const editable =
    locked
      ? false
      : entityType === "quote"
        ? statusEditable
        : statusEditable && orderEditMode;

  const guardMessage =
    locked
      ? "Quote cannot be edited after an order has been created."
      : entityType === "quote"
        ? 'Status must be "Pending Review" to edit research fields.'
        : "Order status does not allow editing research fields.";

  const guardClick = () => {
    if (!editable) {
      toast.warning(guardMessage, {
        description: locked
          ? "This quote is linked to an order and is now read-only."
          : entityType === "quote"
            ? "Update the quote status to Pending Review first."
            : "Research can only be edited in pre-field-work statuses.",
      });
    }
  };

  // ── Research field state ─────────────────────────────────────────────────
  const [lotSizeAcres, setLotSizeAcres] = useState(
    initialData.lotSizeAcres != null ? String(initialData.lotSizeAcres) : ""
  );
  const [lotShape, setLotShape] = useState(initialData.lotShape ?? "");
  const [drivewayType, setDrivewayType] = useState(initialData.drivewayType ?? "");
  const [waterFeatures, setWaterFeatures] = useState(initialData.waterFeatures ?? "");
  const [vegetationDensity, setVegetationDensity] = useState(initialData.vegetationDensity ?? "");
  const [subdivisionStatus, setSubdivisionStatus] = useState(initialData.subdivisionStatus ?? "");
  const [structuresOnProperty, setStructuresOnProperty] = useState<string[]>(
    initialData.structuresOnProperty ?? []
  );
  const [structuresOther, setStructuresOther] = useState(initialData.structuresOther ?? "");
  const [accessIssues, setAccessIssues] = useState(initialData.accessIssues ?? "");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // ── Pricing state ───────────────────────────────────────────────────────
  const [pricingOpen, setPricingOpen] = useState(!!savedBreakdown);
  const [generating, setGenerating] = useState(false);

  const defaultBase = county ? (COUNTY_PRICING[county] ?? 495) : 495;
  const [basePrice, setBasePrice] = useState(
    savedBreakdown ? String(savedBreakdown.basePrice) : String(defaultBase),
  );

  const isRush = priority === "urgent" || priority === "high" || rushFeeApplied === true;
  const [rushFee, setRushFee] = useState(
    savedBreakdown ? String(savedBreakdown.rushFee) : "0",
  );
  const [rushFeeSettingLoaded, setRushFeeSettingLoaded] = useState(!!savedBreakdown);

  useEffect(() => {
    if (rushFeeSettingLoaded || !isRush) return;
    api
      .get<{ key: string; value: unknown }>("/api/settings/rush_fee")
      .then((res) => {
        const v = res.data?.value;
        const amount = typeof v === "number" && v > 0 ? v : 100;
        setRushFee(String(amount));
      })
      .catch(() => {
        setRushFee("100");
      })
      .finally(() => setRushFeeSettingLoaded(true));
  }, [isRush, rushFeeSettingLoaded]);

  const [lineAmounts, setLineAmounts] = useState<Record<string, string>>(() => {
    if (!savedBreakdown) return {};
    const amounts: Record<string, string> = {};
    for (const item of savedBreakdown.lineItems) {
      amounts[item.key] = String(item.amount);
    }
    return amounts;
  });

  const updateLineAmount = (key: string, value: string) => {
    setLineAmounts((prev) => ({ ...prev, [key]: value }));
  };

  // Build line items from current research field state (live, not from server)
  const applicableLineItems = useMemo(() => {
    const items: { key: string; label: string }[] = [];

    const acres = lotSizeAcres ? Number(lotSizeAcres) : null;
    if (acres && acres > 0) {
      items.push({ key: "lot_size", label: `Lot size (${acres} acres)` });
    }
    if (lotShape && lotShape !== "regular_rectangular") {
      items.push({ key: "lot_shape", label: `Lot shape — ${LABEL_MAP[lotShape] ?? lotShape}` });
    }
    if (drivewayType && drivewayType !== "standard_straight" && drivewayType !== "none") {
      items.push({ key: "driveway", label: `Driveway — ${LABEL_MAP[drivewayType] ?? drivewayType}` });
    }
    if (waterFeatures && waterFeatures !== "none") {
      items.push({ key: "water_features", label: `Water features — ${LABEL_MAP[waterFeatures] ?? waterFeatures}` });
    }
    if (vegetationDensity && vegetationDensity !== "minimal") {
      items.push({ key: "vegetation", label: `Vegetation — ${LABEL_MAP[vegetationDensity] ?? vegetationDensity}` });
    }
    if (subdivisionStatus && subdivisionStatus !== "recorded_plat") {
      items.push({ key: "subdivision", label: `Subdivision — ${LABEL_MAP[subdivisionStatus] ?? subdivisionStatus}` });
    }
    if (structuresOnProperty.length > 0) {
      items.push({ key: "structures", label: `Structures on property (${structuresOnProperty.length})` });
    }
    if (accessIssues && accessIssues.trim() !== "") {
      items.push({ key: "access_issues", label: "Access issues" });
    }

    return items;
  }, [lotSizeAcres, lotShape, drivewayType, waterFeatures, vegetationDensity, subdivisionStatus, structuresOnProperty, accessIssues]);

  // Compute total live
  const calculatedTotal = useMemo(() => {
    const base = Number(basePrice) || 0;
    const rush = Number(rushFee) || 0;
    const adjustments = applicableLineItems.reduce(
      (sum, item) => sum + (Number(lineAmounts[item.key]) || 0),
      0,
    );
    return base + adjustments + rush;
  }, [basePrice, rushFee, applicableLineItems, lineAmounts]);

  // ── Handlers ────────────────────────────────────────────────────────────

  const toggleStructure = (val: string) => {
    setStructuresOnProperty((prev) =>
      prev.includes(val) ? prev.filter((s) => s !== val) : [...prev, val]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    try {
      await api.patch(`/api/${entityType}s/${entityId}/research`, {
        lotSizeAcres: lotSizeAcres !== "" ? Number(lotSizeAcres) : null,
        lotShape: lotShape || null,
        drivewayType: drivewayType || null,
        waterFeatures: waterFeatures || null,
        vegetationDensity: vegetationDensity || null,
        subdivisionStatus: subdivisionStatus || null,
        structuresOnProperty,
        structuresOther: structuresOther || null,
        accessIssues: accessIssues || null,
      });
      setSaved(true);
      onSaved?.();
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setSaveError(err instanceof ApiClientError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePrice = async () => {
    setGenerating(true);
    try {
      const payload = {
        basePrice: Number(basePrice) || 0,
        lineItems: applicableLineItems.map((item) => ({
          key: item.key,
          label: item.label,
          amount: Number(lineAmounts[item.key]) || 0,
        })),
        rushFee: Number(rushFee) || 0,
      };
      await api.patch(`/api/${entityType}s/${entityId}/generate-price`, payload);
      toast.success(`${entityType === "quote" ? "Quote" : "Order"} price updated`);
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : "Failed to save price");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="border border-border rounded-lg p-5 bg-card space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-foreground">Property Research</h2>
          {entityType === "quote" && !editable && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              <Lock className="h-3 w-3" />
              Read-only
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {county && (
            <span className="text-xs text-muted-foreground font-mono">
              {county.toUpperCase()} — Base price: ${COUNTY_PRICING[county] ?? 495}
            </span>
          )}
          {entityType === "order" && statusEditable && (
            <Button
              variant={orderEditMode ? "default" : "outline"}
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={() => setOrderEditMode((prev) => !prev)}
            >
              <Pencil className="h-3 w-3" />
              {orderEditMode ? "Editing" : "Edit"}
            </Button>
          )}
        </div>
      </div>
      <Separator />

      {/* Guard overlay */}
      <div className="relative">
        {!editable && entityType === "quote" && (
          <button
            type="button"
            className="absolute inset-0 z-10 cursor-not-allowed"
            onClick={guardClick}
            aria-label="Fields locked — status must be Pending Review"
          />
        )}

        <div className={!editable && entityType === "quote" ? "opacity-50 select-none" : undefined}>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-5">
            <div className="space-y-2">
              <Label htmlFor="lotSizeAcres">Lot Size (acres)</Label>
              <Input
                id="lotSizeAcres"
                type="number"
                step="0.001"
                placeholder="e.g. 0.25"
                value={lotSizeAcres}
                onChange={(e) => setLotSizeAcres(e.target.value)}
                className="max-w-[180px]"
                disabled={!editable}
              />
            </div>
            <SelectField id="lotShape" label="Lot Shape" value={lotShape} options={LOT_SHAPE_OPTIONS} onChange={setLotShape} disabled={!editable} />
            <SelectField id="drivewayType" label="Driveway Type" value={drivewayType} options={DRIVEWAY_TYPE_OPTIONS} onChange={setDrivewayType} disabled={!editable} />
            <SelectField id="waterFeatures" label="Water Features" value={waterFeatures} options={WATER_FEATURES_OPTIONS} onChange={setWaterFeatures} disabled={!editable} />
            <SelectField id="vegetationDensity" label="Vegetation Density" value={vegetationDensity} options={VEGETATION_DENSITY_OPTIONS} onChange={setVegetationDensity} disabled={!editable} />
            <SelectField id="subdivisionStatus" label="Subdivision Status" value={subdivisionStatus} options={SUBDIVISION_STATUS_OPTIONS} onChange={setSubdivisionStatus} disabled={!editable} />
          </div>

          <div className="space-y-2 mt-5">
            <Label>Structures on Property</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
              {STRUCTURES_CHECKLIST.map((s) => (
                <div key={s.value} className="flex items-center gap-2">
                  <Checkbox
                    id={`structure-${s.value}`}
                    checked={structuresOnProperty.includes(s.value)}
                    onCheckedChange={() => toggleStructure(s.value)}
                    disabled={!editable}
                  />
                  <Label htmlFor={`structure-${s.value}`} className="font-normal cursor-pointer">
                    {s.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {structuresOnProperty.length > 0 && (
            <div className="space-y-1.5 mt-5">
              <Label htmlFor="structuresOther">Structures — Other Notes</Label>
              <Input
                id="structuresOther"
                placeholder="Describe any additional structures…"
                value={structuresOther}
                onChange={(e) => setStructuresOther(e.target.value)}
                disabled={!editable}
              />
            </div>
          )}

          <div className="space-y-1.5 mt-5">
            <Label htmlFor="accessIssues">Access Issues</Label>
            <Textarea
              id="accessIssues"
              placeholder="Note any access concerns, locked gates, difficult terrain…"
              rows={3}
              value={accessIssues}
              onChange={(e) => setAccessIssues(e.target.value)}
              disabled={!editable}
            />
          </div>
        </div>
      </div>

      {editable && (
        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={saving} size="sm">
            {saving ? "Saving…" : "Save Research"}
          </Button>
          {saved && (
            <span className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Saved
            </span>
          )}
          {saveError && (
            <span className="text-sm text-destructive">{saveError}</span>
          )}
        </div>
      )}

      {/* ── Quote Pricing ── */}
      <Separator />
      <div>
        <button
          type="button"
          className="w-full flex items-center justify-between py-1 group"
          onClick={() => setPricingOpen((prev) => !prev)}
        >
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-semibold text-foreground">Pricing</h3>
            {currentPrice != null && currentPrice > 0 && (
              <span className="text-sm font-mono font-medium text-emerald-600 dark:text-emerald-400">
                ${Number(currentPrice).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!pricingOpen && (
              <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                {savedBreakdown ? "View breakdown" : "Build price"}
              </span>
            )}
            {pricingOpen ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
        </button>

        {pricingOpen && (
          <div className="mt-3 space-y-4">
            {entityType === "order" && !county && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                Set the county on the order before calculating price.
              </div>
            )}
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-1">
              {/* Base price — always shown, editable */}
              <PriceRow
                label={county ? `Base price (${county.charAt(0).toUpperCase() + county.slice(1)} County)` : "Base price"}
                amount={basePrice}
                onChange={setBasePrice}
                disabled={!editable}
                variant="base"
              />

              {/* Line items from research fields */}
              {applicableLineItems.length > 0 && (
                <>
                  <Separator className="my-2" />
                  {applicableLineItems.map((item) => (
                    <PriceRow
                      key={item.key}
                      label={item.label}
                      amount={lineAmounts[item.key] ?? "0"}
                      onChange={(v) => updateLineAmount(item.key, v)}
                      disabled={!editable}
                      variant="adjustment"
                    />
                  ))}
                </>
              )}

              {/* Rush fee */}
              {(isRush || Number(rushFee) > 0) && (
                <>
                  <Separator className="my-2" />
                  <PriceRow
                    label="Rush fee"
                    amount={rushFee}
                    onChange={setRushFee}
                    disabled={!editable}
                    variant="rush"
                  />
                </>
              )}

              {/* Total */}
              <Separator className="my-2" />
              <div className="flex items-center justify-between py-1">
                <span className="text-sm font-semibold text-foreground">Total</span>
                <span className="font-mono text-lg font-semibold">
                  ${calculatedTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {editable && (
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleGeneratePrice}
                  disabled={generating || (entityType === "order" && !county)}
                  size="sm"
                  className="gap-1.5"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  {generating
                    ? "Saving…"
                    : currentPrice && currentPrice > 0
                      ? "Update Price"
                      : "Generate Price"}
                </Button>
              </div>
            )}

            {!editable && (
              <p className="text-xs text-muted-foreground italic">
                {locked
                  ? "Quote is linked to an order and cannot be edited."
                  : entityType === "quote"
                    ? 'Status must be "Pending Review" to generate or update the price.'
                    : "Order status does not allow editing pricing."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
