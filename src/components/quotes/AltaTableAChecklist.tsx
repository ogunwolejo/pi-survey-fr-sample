"use client";

import { useState } from "react";
import { Plus, Trash2, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { Checkbox } from "@/src/components/ui/checkbox";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { api, ApiClientError } from "@/src/lib/api-client";
import { QuoteStatus } from "@/src/enums/quote-status";

interface AltaTableAItem {
  id: string;
  label: string;
  description: string;
  hasSubItems?: boolean;
  subItems?: Array<{ id: string; label: string; description: string }>;
  hasFillIn?: boolean;
  fillInLabel?: string;
}

const ALTA_TABLE_A_ITEMS: AltaTableAItem[] = [
  { id: "1", label: "Item 1", description: "Monuments placed (or reference monument/witness) at all major corners of the boundary" },
  { id: "2", label: "Item 2", description: "Address(es) of the surveyed property" },
  { id: "3", label: "Item 3", description: "Flood zone classification based on federal Flood Insurance Rate Maps (FIRM)" },
  { id: "4", label: "Item 4", description: "Gross land area (and other areas if specified by the client)" },
  { id: "5", label: "Item 5", description: "Vertical relief with source of information, contour interval, datum, and originating benchmark" },
  {
    id: "6",
    label: "Item 6 — Zoning",
    description: "Zoning classification and related information",
    hasSubItems: true,
    subItems: [
      { id: "6a", label: "Item 6(a)", description: "List zoning classification, setback requirements, height/floor space restrictions, and parking requirements on the plat/map" },
      { id: "6b", label: "Item 6(b)", description: "Graphically depict zoning setback requirements on the plat/map" },
    ],
  },
  {
    id: "7",
    label: "Item 7 — Building Dimensions",
    description: "Building dimensions and square footage",
    hasSubItems: true,
    subItems: [
      { id: "7a", label: "Item 7(a)", description: "Exterior dimensions of all buildings at ground level" },
      { id: "7b1", label: "Item 7(b)(1)", description: "Square footage of exterior footprint of all buildings at ground level" },
      { id: "7b2", label: "Item 7(b)(2)", description: "Square footage of other areas as specified by the client" },
      { id: "7c", label: "Item 7(c)", description: "Measured height of all buildings above grade at a client-specified location" },
    ],
  },
  { id: "8", label: "Item 8", description: "Substantial features observed during fieldwork (e.g., parking lots, billboards, signs, swimming pools, landscaped areas, refuse areas)" },
  { id: "9", label: "Item 9", description: "Parking spaces — number and type (disabled, motorcycle, regular, specialized) and striping" },
  { id: "10", label: "Item 10", description: "Division/party walls — determination of relationship and location with respect to adjoining properties" },
  {
    id: "11",
    label: "Item 11 — Underground Utilities",
    description: "Evidence of underground utilities",
    hasSubItems: true,
    subItems: [
      { id: "11a", label: "Item 11(a)", description: "Underground utilities as determined by plans and/or reports provided by client" },
      { id: "11b", label: "Item 11(b)", description: "Underground utilities as determined by markings coordinated by the surveyor (utility locate request)" },
    ],
  },
  { id: "12", label: "Item 12", description: "Governmental agency survey-related requirements (e.g., HUD surveys, BLM lease surveys) as specified by the client" },
  { id: "13", label: "Item 13", description: "Names of adjoining owners per current tax records" },
  { id: "14", label: "Item 14", description: "Distance to nearest intersecting street, as specified by the client" },
  { id: "15", label: "Item 15", description: "Rectified orthophotography, photogrammetric mapping, airborne/mobile laser scanning, or remote sensing" },
  { id: "16", label: "Item 16", description: "Evidence of recent earth moving work, building construction, or building additions observed during fieldwork" },
  { id: "17", label: "Item 17", description: "Proposed changes in street right-of-way lines and evidence of recent street/sidewalk construction or repairs" },
  { id: "18", label: "Item 18", description: "Offsite (appurtenant) easements — plottable offsite easements disclosed in documents as part of the survey" },
  { id: "19", label: "Item 19", description: "Professional liability insurance coverage", hasFillIn: true, fillInLabel: "Minimum insurance amount ($)" },
];

interface CustomItem {
  id: string;
  description: string;
  selected: boolean;
}

interface Selections {
  items: Record<string, boolean>;
  item19InsuranceAmount?: number;
  customItems: CustomItem[];
  notes: string;
}

interface AltaTableAChecklistProps {
  quoteId: string;
  status?: string;
  initialSelections?: {
    items?: Record<string, boolean>;
    item19InsuranceAmount?: number;
    customItems?: Array<{ id: string; description: string; selected: boolean }>;
    notes?: string;
  };
  onSaved?: () => void;
}

function newCustomItemId(): string {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function AltaTableAChecklist({ quoteId, status, initialSelections, onSaved }: AltaTableAChecklistProps) {
  const editable = status === QuoteStatus.PENDING_REVIEW;
  const [selections, setSelections] = useState<Selections>({
    items: initialSelections?.items ?? {},
    item19InsuranceAmount: initialSelections?.item19InsuranceAmount,
    customItems: initialSelections?.customItems ?? [],
    notes: initialSelections?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const toggleItem = (id: string, checked: boolean) => {
    setSelections((prev) => ({ ...prev, items: { ...prev.items, [id]: checked } }));
    setSaved(false);
  };

  const toggleParentWithSubItems = (item: AltaTableAItem, checked: boolean) => {
    const next: Record<string, boolean> = { ...selections.items, [item.id]: checked };
    item.subItems?.forEach((sub) => { next[sub.id] = checked; });
    setSelections((prev) => ({ ...prev, items: next }));
    setSaved(false);
  };

  const addCustomItem = () => {
    setSelections((prev) => ({
      ...prev,
      customItems: [...prev.customItems, { id: newCustomItemId(), description: "", selected: false }],
    }));
    setSaved(false);
  };

  const removeCustomItem = (id: string) => {
    setSelections((prev) => ({ ...prev, customItems: prev.customItems.filter((c) => c.id !== id) }));
    setSaved(false);
  };

  const updateCustomItem = (id: string, patch: Partial<CustomItem>) => {
    setSelections((prev) => ({
      ...prev,
      customItems: prev.customItems.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/api/quotes/${quoteId}/alta-table-a`, {
        altaTableASelections: {
          items: selections.items,
          ...(selections.items["19"] && selections.item19InsuranceAmount !== undefined
            ? { item19InsuranceAmount: selections.item19InsuranceAmount }
            : {}),
          customItems: selections.customItems.length > 0 ? selections.customItems : undefined,
          notes: selections.notes.trim() || undefined,
        },
      });
      setSaved(true);
      onSaved?.();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const renderItem = (item: AltaTableAItem) => {
    const isChecked = selections.items[item.id] === true;

    if (item.hasSubItems && item.subItems) {
      return (
        <div key={item.id} className="space-y-1.5">
          <div className="flex items-start gap-2.5">
            <Checkbox
              id={`alta-${item.id}`}
              checked={isChecked}
              onCheckedChange={(v) => toggleParentWithSubItems(item, v === true)}
              className="mt-0.5"
            />
            <Label htmlFor={`alta-${item.id}`} className="text-sm leading-snug cursor-pointer">
              <span className="font-medium">{item.label}</span>
              <span className="text-muted-foreground ml-1.5">{item.description}</span>
            </Label>
          </div>
          <div className="ml-6 space-y-1.5 border-l border-border pl-3">
            {item.subItems.map((sub) => (
              <div key={sub.id} className="flex items-start gap-2.5">
                <Checkbox
                  id={`alta-${sub.id}`}
                  checked={selections.items[sub.id] === true}
                  onCheckedChange={(v) => toggleItem(sub.id, v === true)}
                  className="mt-0.5"
                />
                <Label htmlFor={`alta-${sub.id}`} className="text-sm leading-snug cursor-pointer">
                  <span className="font-medium">{sub.label}</span>
                  <span className="text-muted-foreground ml-1.5">{sub.description}</span>
                </Label>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div key={item.id} className="space-y-1.5">
        <div className="flex items-start gap-2.5">
          <Checkbox
            id={`alta-${item.id}`}
            checked={isChecked}
            onCheckedChange={(v) => toggleItem(item.id, v === true)}
            className="mt-0.5"
          />
          <Label htmlFor={`alta-${item.id}`} className="text-sm leading-snug cursor-pointer">
            <span className="font-medium">{item.label}</span>
            <span className="text-muted-foreground ml-1.5">{item.description}</span>
          </Label>
        </div>
        {item.hasFillIn && isChecked && (
          <div className="ml-6">
            <Label htmlFor="item19-amount" className="text-xs text-muted-foreground mb-1 block">
              {item.fillInLabel}
            </Label>
            <Input
              id="item19-amount"
              type="number"
              min={0}
              placeholder="e.g. 1000000"
              className="w-48 h-8 text-sm"
              value={selections.item19InsuranceAmount ?? ""}
              onChange={(e) => {
                const val = e.target.value === "" ? undefined : Number(e.target.value);
                setSelections((prev) => ({ ...prev, item19InsuranceAmount: val }));
                setSaved(false);
              }}
            />
          </div>
        )}
      </div>
    );
  };

  const guardClick = () => {
    if (!editable) {
      toast.warning("Status must be \"Pending Review\" to edit ALTA fields.", {
        description: "Update the quote status to Pending Review first.",
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 flex-wrap">
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-0.5">ALTA/NSPS Table A Optional Items</h3>
          <p className="text-xs text-muted-foreground">Select items requested by the client for this survey.</p>
        </div>
        {!editable && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            <Lock className="h-3 w-3" />
            Read-only
          </span>
        )}
      </div>

      <div className="relative">
        {!editable && (
          <button
            type="button"
            className="absolute inset-0 z-10 cursor-not-allowed"
            onClick={guardClick}
            aria-label="Fields locked — status must be Pending Review"
          />
        )}

        <div className={!editable ? "opacity-50 select-none" : undefined}>
          <div className="space-y-3">
            {ALTA_TABLE_A_ITEMS.map((item) => renderItem(item))}
          </div>

          {/* Custom items */}
          <div className="space-y-2 mt-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Custom Items</p>
            {selections.customItems.map((custom) => (
              <div key={custom.id} className="flex items-center gap-2">
                <Checkbox
                  id={`custom-${custom.id}`}
                  checked={custom.selected}
                  onCheckedChange={(v) => updateCustomItem(custom.id, { selected: v === true })}
                  disabled={!editable}
                />
                <Input
                  className="h-8 text-sm flex-1"
                  placeholder="Custom item description"
                  value={custom.description}
                  onChange={(e) => updateCustomItem(custom.id, { description: e.target.value })}
                  disabled={!editable}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => removeCustomItem(custom.id)}
                  disabled={!editable}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            {editable && (
              <Button type="button" variant="outline" size="sm" onClick={addCustomItem}>
                <Plus className="h-3.5 w-3.5 mr-1.5" />
                Add Item
              </Button>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5 mt-5">
            <Label htmlFor="alta-notes" className="text-sm font-medium">Notes</Label>
            <Textarea
              id="alta-notes"
              rows={3}
              placeholder="Any additional client requirements or notes…"
              className="text-sm resize-none"
              value={selections.notes}
              onChange={(e) => {
                setSelections((prev) => ({ ...prev, notes: e.target.value }));
                setSaved(false);
              }}
              disabled={!editable}
            />
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}
      {saved && <p className="text-xs text-green-600 dark:text-green-400">Saved.</p>}

      {editable && (
        <Button onClick={handleSave} disabled={saving} size="sm">
          {saving ? "Saving…" : "Save Table A Selections"}
        </Button>
      )}
    </div>
  );
}
