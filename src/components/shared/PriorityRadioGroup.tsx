"use client";

import { RadioGroup, RadioGroupItem } from "@/src/components/ui/radio-group";
import { cn } from "@/src/lib/utils";
import { PRIORITY_RADIO_OPTIONS } from "./form-constants";

interface PriorityRadioGroupProps {
  value: string | undefined;
  onChange: (value: "normal" | "high") => void;
  className?: string;
}

function normalizePriority(value: string | undefined): "normal" | "high" {
  if (value === "high" || value === "urgent") return "high";
  return "normal";
}

export function PriorityRadioGroup({
  value,
  onChange,
  className,
}: PriorityRadioGroupProps) {
  const normalizedValue = normalizePriority(value);

  return (
    <RadioGroup
      value={normalizedValue}
      onValueChange={(v) => onChange(v as "normal" | "high")}
      className={cn("gap-3", className)}
    >
      {PRIORITY_RADIO_OPTIONS.map((option) => (
        <label
          key={option.value}
          className="flex items-start gap-3 cursor-pointer"
        >
          <RadioGroupItem value={option.value} className="mt-0.5 shrink-0" />
          <div className="flex flex-col">
            <span className="text-sm font-medium text-foreground leading-none">
              {option.label}
            </span>
            <span className="text-xs font-normal text-muted-foreground mt-1">
              {option.description}
            </span>
          </div>
        </label>
      ))}
    </RadioGroup>
  );
}
