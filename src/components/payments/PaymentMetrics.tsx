"use client";

import { DollarSign, TrendingUp, Calendar, BarChart3 } from "lucide-react";
import { MetricCard, MetricCardGroup } from "@/src/components/shared/MetricCard";
import type { PaymentSummary } from "@/src/types/payment";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

interface PaymentMetricsProps {
  data: PaymentSummary | null;
  loading: boolean;
}

export function PaymentMetrics({ data, loading }: PaymentMetricsProps) {
  return (
    <MetricCardGroup>
      <MetricCard
        title="Collected This Month"
        value={data ? formatCurrency(data.totalCollectedThisMonth) : "$0"}
        icon={<DollarSign />}
        loading={loading}
      />
      <MetricCard
        title="Outstanding Balance"
        value={data ? formatCurrency(data.totalOutstandingBalance) : "$0"}
        icon={<TrendingUp />}
        loading={loading}
      />
      <MetricCard
        title="Payments This Week"
        value={data?.paymentsThisWeek ?? 0}
        icon={<Calendar />}
        loading={loading}
      />
      <MetricCard
        title="Average Payment"
        value={data ? formatCurrency(data.averagePaymentAmount) : "$0"}
        icon={<BarChart3 />}
        loading={loading}
      />
    </MetricCardGroup>
  );
}
