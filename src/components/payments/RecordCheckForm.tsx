"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Textarea } from "@/src/components/ui/textarea";
import { collectCheckPayment } from "@/src/hooks/usePayments";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function todayISO(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

interface RecordCheckFormProps {
  orderId: string;
  jobId?: string | null;
  balanceRemaining: number;
  onSuccess: () => void;
  onBack: () => void;
}

export function RecordCheckForm({
  orderId,
  jobId,
  balanceRemaining,
  onSuccess,
  onBack,
}: RecordCheckFormProps) {
  const [checkNumber, setCheckNumber] = useState("");
  const [amount, setAmount] = useState(balanceRemaining.toString());
  const [checkDate, setCheckDate] = useState(todayISO());
  const [bankName, setBankName] = useState("");
  const [memo, setMemo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (!checkNumber.trim()) {
      setError("Check number is required");
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be a positive number");
      return;
    }
    if (!checkDate) {
      setError("Check date is required");
      return;
    }

    setLoading(true);
    try {
      await collectCheckPayment(
        orderId,
        {
          amount: parsedAmount,
          checkNumber: checkNumber.trim(),
          checkDate,
          bankName: bankName.trim() || undefined,
          memo: memo.trim() || undefined,
        },
        jobId,
      );
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-destructive/10 text-destructive text-sm rounded-md p-3">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="checkNumber">Check Number *</Label>
        <Input
          id="checkNumber"
          value={checkNumber}
          onChange={(e) => setCheckNumber(e.target.value)}
          placeholder="e.g. 1234"
          maxLength={50}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">
          Amount * <span className="text-xs text-muted-foreground">(Balance: {formatCurrency(balanceRemaining)})</span>
        </Label>
        <Input
          id="amount"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="checkDate">Check Date *</Label>
        <Input
          id="checkDate"
          type="date"
          value={checkDate}
          onChange={(e) => setCheckDate(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="bankName">Bank Name</Label>
        <Input
          id="bankName"
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          placeholder="e.g. Chase Bank"
          maxLength={100}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="memo">Memo</Label>
        <Textarea
          id="memo"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="Optional notes..."
          rows={2}
          maxLength={500}
        />
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={loading}>
          Back
        </Button>
        <Button type="submit" disabled={loading} className="flex-1">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Record Check Payment
        </Button>
      </div>
    </form>
  );
}
