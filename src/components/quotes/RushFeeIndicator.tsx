"use client";

import { useState, useEffect } from "react";
import { differenceInBusinessDays } from "date-fns";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { api, ApiClientError } from "@/src/lib/api-client";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";

const DEFAULT_RUSH_FEE = 100;

function useRushFeeSetting(): number {
  const [fee, setFee] = useState(DEFAULT_RUSH_FEE);
  useEffect(() => {
    api
      .get<{ key: string; value: unknown }>("/api/settings/rush_fee")
      .then((res) => {
        const v = res.data?.value;
        if (typeof v === "number" && v > 0) setFee(v);
      })
      .catch(() => {});
  }, []);
  return fee;
}

interface PriceBreakdown {
  basePrice: number;
  lineItems: { key: string; label: string; amount: number }[];
  rushFee: number;
  totalPrice: number;
}

interface RushFeeIndicatorProps {
  entityType: "quote" | "order";
  entityId: string;
  closingDate?: string | null;
  rushFeeApplied: boolean;
  rushFeeAmount?: number | null;
  rushFeeWaived: boolean;
  rushFeeWaivedReason?: string | null;
  priceBreakdown?: PriceBreakdown | null;
  onUpdated?: () => void;
  readOnly?: boolean;
}

export function RushFeeIndicator({
  entityType,
  entityId,
  closingDate,
  rushFeeApplied,
  rushFeeAmount,
  rushFeeWaived,
  rushFeeWaivedReason,
  priceBreakdown,
  onUpdated,
  readOnly = false,
}: RushFeeIndicatorProps) {
  const rushFeeSetting = useRushFeeSetting();

  const isRushOrder =
    closingDate != null &&
    differenceInBusinessDays(new Date(closingDate), new Date()) < 7;

  const [waiveReason, setWaiveReason] = useState("");
  const [showWaiveForm, setShowWaiveForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isRushOrder && !rushFeeApplied) return null;

  const callRushFeeApi = async (body: Record<string, unknown>): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await api.patch(`/api/${entityType}s/${entityId}/rush-fee`, body);
      onUpdated?.();
      return true;
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Action failed";
      setError(msg);
      toast.error(msg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const rushAppliedKey = entityType === "quote" ? "rushFeeApplied" : "isRush";

  const handleApply = async () => {
    if (rushFeeApplied && !rushFeeWaived) {
      const amount = rushFeeAmount ?? rushFeeSetting;
      toast.info(`Rush fee of $${amount} has already been applied`);
      return;
    }

    const breakdownAmount = priceBreakdown?.rushFee ?? 0;
    const feeAmount = breakdownAmount > 0 ? breakdownAmount : rushFeeSetting;

    const ok = await callRushFeeApi({
      [rushAppliedKey]: true,
      rushFeeWaived: false,
      rushFeeAmount: feeAmount,
    });

    if (ok) {
      toast.success(
        breakdownAmount > 0
          ? `Rush fee of $${breakdownAmount} confirmed and applied`
          : `Rush fee of $${feeAmount} applied successfully`,
      );
    }
  };

  const handleWaive = async () => {
    if (!waiveReason.trim()) return;
    const ok = await callRushFeeApi({
      [rushAppliedKey]: true,
      rushFeeWaived: true,
      rushFeeWaivedReason: waiveReason,
    });
    if (ok) toast.success("Rush fee waived successfully");
    setShowWaiveForm(false);
    setWaiveReason("");
  };

  return (
    <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {isRushOrder && (
          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700">
            <AlertTriangle className="h-3.5 w-3.5 mr-1" />
            Rush Order
          </Badge>
        )}

        {rushFeeApplied && !rushFeeWaived && (
          <>
            <Badge variant="secondary">
              ${rushFeeAmount ?? rushFeeSetting} Rush Fee
            </Badge>
            {!readOnly && (
              <Button
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => setShowWaiveForm((v) => !v)}
              >
                Waive
              </Button>
            )}
          </>
        )}

        {rushFeeWaived && (
          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
            Rush Fee Waived
          </Badge>
        )}

        {isRushOrder && !rushFeeApplied && !readOnly && (
          <Button size="sm" disabled={loading} onClick={() => void handleApply()}>
            {loading ? "Applying…" : `Apply $${rushFeeSetting} Rush Fee`}
          </Button>
        )}
      </div>

      {rushFeeWaived && rushFeeWaivedReason && (
        <p className="text-xs text-muted-foreground">Reason: {rushFeeWaivedReason}</p>
      )}

      {showWaiveForm && !readOnly && (
        <div className="flex items-end gap-2 flex-wrap">
          <div className="flex-1 min-w-[200px] space-y-1">
            <Label htmlFor="waiveReason" className="text-xs">
              Waive reason
            </Label>
            <Input
              id="waiveReason"
              value={waiveReason}
              onChange={(e) => setWaiveReason(e.target.value)}
              placeholder="e.g. VIP client, pre-approved…"
            />
          </div>
          <Button
            size="sm"
            disabled={loading || !waiveReason.trim()}
            onClick={() => void handleWaive()}
          >
            {loading ? "Saving…" : "Confirm Waive"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowWaiveForm(false)}
          >
            Cancel
          </Button>
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
