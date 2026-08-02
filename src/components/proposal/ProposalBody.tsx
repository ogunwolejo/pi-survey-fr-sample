"use client";

import { useState } from "react";
import { ChevronDown, MapPin, FileText, Clock, Building2 } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";

import type { ProposalData } from "./types";

interface ProposalBodyProps {
  quote: ProposalData["quote"];
  termsAndConditions: string;
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 py-3 border-b border-zinc-100 last:border-0">
      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-50 shrink-0 mt-0.5">
        <Icon className="size-4 text-[#FF8401]" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-0.5">
          {label}
        </p>
        <p className="text-sm font-medium text-zinc-900">{value}</p>
      </div>
    </div>
  );
}

function capitalize(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ProposalBody({ quote, termsAndConditions }: ProposalBodyProps) {
  const [tcExpanded, setTcExpanded] = useState(false);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quote Details</CardTitle>
          <p className="text-sm text-zinc-500">
            Reference{" "}
            <span className="font-mono text-[#FF8401] font-semibold">
              {quote.quoteNumber}
            </span>
          </p>
        </CardHeader>

        <CardContent className="space-y-0">
          <DetailRow icon={MapPin} label="Property Address" value={quote.propertyAddress || "—"} />
          <DetailRow icon={FileText} label="Survey Type" value={capitalize(quote.surveyType)} />
          {quote.estimatedTimeframe && (
            <DetailRow
              icon={Clock}
              label="Estimated Timeframe"
              value={quote.estimatedTimeframe}
            />
          )}
          <DetailRow icon={Building2} label="Country" value={capitalize(quote.country)} />
        </CardContent>
      </Card>

      {termsAndConditions && (
        <Card>
          <CardContent className="pt-0">
            <button
              type="button"
              onClick={() => setTcExpanded((prev) => !prev)}
              className="flex items-center justify-between w-full py-3 text-left group"
            >
              <span className="text-sm font-semibold text-zinc-900">
                Terms &amp; Conditions
              </span>
              <ChevronDown
                className={`size-4 text-zinc-400 transition-transform duration-200 ${
                  tcExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className={`overflow-hidden transition-all duration-300 ${
                tcExpanded ? "max-h-[600px]" : "max-h-24"
              }`}
            >
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 text-sm text-zinc-600 leading-relaxed whitespace-pre-wrap">
                {termsAndConditions}
              </div>
            </div>

            {!tcExpanded && (
              <button
                type="button"
                onClick={() => setTcExpanded(true)}
                className="text-xs text-[#FF8401] hover:underline mt-2 font-medium"
              >
                Show full terms
              </button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
