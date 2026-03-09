"use client";

import { useState } from "react";
import { CreditCard, Building2, Loader2, BadgePercent } from "lucide-react";

import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Label } from "@/src/components/ui/label";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/src/components/ui/radio-group";

type PaymentMethod = "credit_card" | "ach";

interface PaymentMethodSelectorProps {
  baseAmount: number;
  taxAmount: number;
  depositPercentage: number;
  paymentTerms: string;
  onProceed: (method: PaymentMethod, payFullWithDiscount: boolean) => Promise<void>;
  isLoading: boolean;
}

const CARD_FEE_RATE = 0.03;
const DISCOUNT_RATE = 0.05;

function formatCurrency(amount: number): string {
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  });
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

type PaymentChoice = "deposit" | "full_discounted";

function calculateAmounts(
  baseAmount: number,
  depositPercentage: number,
  method: PaymentMethod,
  paymentChoice: PaymentChoice | null,
) {
  let chargeBase: number;

  if (paymentChoice === "full_discounted") {
    chargeBase = roundCents(baseAmount * (1 - DISCOUNT_RATE));
  } else if (depositPercentage < 100) {
    chargeBase = roundCents(baseAmount * (depositPercentage / 100));
  } else {
    chargeBase = baseAmount;
  }

  const fee = method === "credit_card"
    ? roundCents(chargeBase * CARD_FEE_RATE)
    : 0;

  return { chargeBase, fee, total: roundCents(chargeBase + fee) };
}

export function PaymentMethodSelector({
  baseAmount,
  taxAmount,
  depositPercentage,
  paymentTerms,
  onProceed,
  isLoading,
}: PaymentMethodSelectorProps) {
  const [method, setMethod] = useState<PaymentMethod>("credit_card");

  const isDeposit = depositPercentage < 100;
  const hasDiscountOption = paymentTerms === "full_with_discount";
  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice | null>(
    isDeposit ? "deposit" : null,
  );

  const { chargeBase, fee, total } = calculateAmounts(
    baseAmount,
    depositPercentage,
    method,
    paymentChoice,
  );

  const remainingBalance = isDeposit && paymentChoice !== "full_discounted"
    ? roundCents(baseAmount - chargeBase)
    : 0;

  const isPayingFullDiscount = paymentChoice === "full_discounted";
  const heading = isDeposit && !isPayingFullDiscount ? "Deposit Payment" : "Choose Payment Method";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0">
            <CreditCard className="size-4 text-[#FF8401]" />
          </div>
          <CardTitle className="text-lg">{heading}</CardTitle>
        </div>
        {isDeposit && !isPayingFullDiscount && (
          <p className="text-sm font-semibold text-[#FF8401] mt-1">
            {depositPercentage}% Deposit Required
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-5">
        {hasDiscountOption && isDeposit && (
          <DepositOrFullToggle
            depositPercentage={depositPercentage}
            depositAmount={roundCents(baseAmount * (depositPercentage / 100))}
            discountedTotal={roundCents(baseAmount * (1 - DISCOUNT_RATE))}
            choice={paymentChoice ?? "deposit"}
            onChange={setPaymentChoice}
          />
        )}

        <RadioGroup
          value={method}
          onValueChange={(v) => setMethod(v as PaymentMethod)}
          className="gap-3"
        >
          <PaymentOption
            value="credit_card"
            icon={<CreditCard className="size-5 text-zinc-600" />}
            label="Credit / Debit Card"
            description={`${(CARD_FEE_RATE * 100).toFixed(0)}% processing fee applies`}
            selected={method === "credit_card"}
          />
          <PaymentOption
            value="ach"
            icon={<Building2 className="size-5 text-zinc-600" />}
            label="ACH Bank Transfer"
            description="No processing fee"
            selected={method === "ach"}
          />
        </RadioGroup>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4 space-y-2">
          <SummaryRow
            label={isPayingFullDiscount ? "Full price" : "Base amount"}
            value={isPayingFullDiscount ? formatCurrency(baseAmount) : formatCurrency(chargeBase)}
          />
          {isPayingFullDiscount && (
            <SummaryRow
              label="Early payment discount (5%)"
              value={`-${formatCurrency(roundCents(baseAmount * DISCOUNT_RATE))}`}
              valueClassName="text-green-700"
            />
          )}
          {taxAmount > 0 && (
            <SummaryRow label="Tax" value={formatCurrency(taxAmount)} />
          )}
          <SummaryRow
            label="Processing fee"
            value={fee > 0 ? formatCurrency(fee) : "No fee"}
            valueClassName={fee > 0 ? "text-amber-700" : "text-green-700"}
          />
          <div className="border-t border-zinc-200 pt-2 mt-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-900">
              Total due
            </span>
            <span className="text-base font-bold font-mono text-[#FF8401]">
              {formatCurrency(total + taxAmount)}
            </span>
          </div>
        </div>

        {remainingBalance > 0 && (
          <p className="text-sm text-zinc-500 text-center">
            Remaining balance of{" "}
            <span className="font-semibold font-mono text-zinc-700">
              {formatCurrency(remainingBalance)}
            </span>{" "}
            due at closing
          </p>
        )}

        <Button
          onClick={() => onProceed(method, isPayingFullDiscount)}
          disabled={isLoading}
          className="w-full bg-[#FF8401] hover:bg-[#E67601] text-white h-11"
        >
          {isLoading ? (
            <>
              <Loader2 className="size-4 mr-2 animate-spin" />
              Creating Invoice…
            </>
          ) : (
            `Proceed to Payment — ${formatCurrency(total + taxAmount)}`
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

function DepositOrFullToggle({
  depositPercentage,
  depositAmount,
  discountedTotal,
  choice,
  onChange,
}: {
  depositPercentage: number;
  depositAmount: number;
  discountedTotal: number;
  choice: PaymentChoice;
  onChange: (c: PaymentChoice) => void;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-1 space-y-1">
      <ToggleOption
        selected={choice === "deposit"}
        onClick={() => onChange("deposit")}
        label={`Pay ${depositPercentage}% deposit`}
        sublabel={formatCurrency(depositAmount)}
      />
      <ToggleOption
        selected={choice === "full_discounted"}
        onClick={() => onChange("full_discounted")}
        label="Pay in full now and save 5%"
        sublabel={formatCurrency(discountedTotal)}
        badge={<BadgePercent className="size-4 text-green-600" />}
      />
    </div>
  );
}

function ToggleOption({
  selected,
  onClick,
  label,
  sublabel,
  badge,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  sublabel: string;
  badge?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between rounded-md px-4 py-3 text-left transition-colors ${
        selected
          ? "bg-orange-50 border border-[#FF8401]/30"
          : "hover:bg-zinc-50 border border-transparent"
      }`}
    >
      <div className="flex items-center gap-2">
        {badge}
        <span className={`text-sm font-medium ${selected ? "text-zinc-900" : "text-zinc-600"}`}>
          {label}
        </span>
      </div>
      <span className={`text-sm font-mono font-semibold ${selected ? "text-[#FF8401]" : "text-zinc-500"}`}>
        {sublabel}
      </span>
    </button>
  );
}

function PaymentOption({
  value,
  icon,
  label,
  description,
  selected,
}: {
  value: string;
  icon: React.ReactNode;
  label: string;
  description: string;
  selected: boolean;
}) {
  return (
    <Label
      htmlFor={value}
      className={`flex items-center gap-3 rounded-lg border p-4 cursor-pointer transition-colors ${
        selected
          ? "border-[#FF8401] bg-orange-50/50 ring-1 ring-[#FF8401]/20"
          : "border-zinc-200 hover:border-zinc-300 bg-white"
      }`}
    >
      <RadioGroupItem id={value} value={value} />
      <div className="flex items-center gap-3 flex-1">
        {icon}
        <div>
          <p className="text-sm font-medium text-zinc-900">{label}</p>
          <p className="text-xs text-zinc-500">{description}</p>
        </div>
      </div>
    </Label>
  );
}

function SummaryRow({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-zinc-500">{label}</span>
      <span className={`text-sm font-mono font-medium ${valueClassName ?? "text-zinc-900"}`}>
        {value}
      </span>
    </div>
  );
}
