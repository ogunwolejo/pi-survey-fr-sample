"use client";

import type { ReactNode } from "react";
import Link from "next/link";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  trend?: "up" | "down" | "neutral";
  trendLabel?: string;
  /** Navigate to filtered view on click */
  href?: string;
  loading?: boolean;
}

export function MetricCard({ title, value, icon, trend, trendLabel, href, loading }: MetricCardProps) {
  const content = (
    <div className="bg-card border border-border rounded-lg p-2.5 sm:p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">{title}</p>
          {loading ? (
            <div className="mt-1 h-6 sm:h-8 w-16 sm:w-24 rounded bg-muted animate-pulse" />
          ) : (
            <p className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-bold text-foreground">{value}</p>
          )}
          {trendLabel && !loading && (
            <p
              className={`mt-0.5 sm:mt-1 text-[10px] sm:text-xs font-medium ${
                trend === "up"
                  ? "text-success"
                  : trend === "down"
                    ? "text-destructive"
                    : "text-muted-foreground"
              }`}
            >
              {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"} {trendLabel}
            </p>
          )}
        </div>
        {icon && (
          <div className="ml-2 sm:ml-3 flex-shrink-0 text-primary opacity-80 [&>svg]:h-4 [&>svg]:w-4 sm:[&>svg]:h-5 sm:[&>svg]:w-5">{icon}</div>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    );
  }
  return content;
}

interface MetricCardGroupProps {
  children: ReactNode;
}

export function MetricCardGroup({ children }: MetricCardGroupProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
      {children}
    </div>
  );
}
