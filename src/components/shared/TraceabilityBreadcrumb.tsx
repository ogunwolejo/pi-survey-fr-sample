"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface TraceabilityLink {
  label: string;
  href?: string;
  current?: boolean;
}

interface TraceabilityBreadcrumbProps {
  chain: TraceabilityLink[];
}

export function TraceabilityBreadcrumb({ chain }: TraceabilityBreadcrumbProps) {
  const visible = chain.filter((c) => Boolean(c.label));
  if (visible.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      {visible.map((item, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <ArrowRight className="h-3 w-3" />}
          {item.href && !item.current ? (
            <Link
              href={item.href}
              className="font-mono text-primary hover:underline"
            >
              {item.label}
            </Link>
          ) : (
            <span
              className={`font-mono ${item.current ? "text-foreground font-semibold" : ""}`}
            >
              {item.label}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
