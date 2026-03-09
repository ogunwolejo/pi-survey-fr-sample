"use client";

import Link from "next/link";
import { FileText, ClipboardList, Briefcase, Receipt } from "lucide-react";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import type { PaymentDetail } from "@/src/types/payment";

function EntityCard({
  icon,
  label,
  number,
  status,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  number: string | null;
  status: string | null;
  href: string | null;
}) {
  if (!number) {
    return (
      <div className="bg-muted/30 border border-border/50 rounded-lg p-4 flex items-center gap-3 opacity-50">
        <div className="text-muted-foreground">{icon}</div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-sm">—</p>
        </div>
      </div>
    );
  }

  const content = (
    <div className="bg-card border border-border rounded-lg p-4 flex items-center gap-3 hover:shadow-md transition-shadow">
      <div className="text-primary">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold font-mono truncate">{number}</p>
      </div>
      {status && <StatusBadge status={status} />}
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

interface PaymentEntityCardsProps {
  payment: PaymentDetail;
}

export function PaymentEntityCards({ payment }: PaymentEntityCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <EntityCard
        icon={<FileText className="h-5 w-5" />}
        label="Quote"
        number={payment.quote?.quoteNumber ?? null}
        status={payment.quote?.status ?? null}
        href={payment.quote ? `/quotes/${payment.quote.id}` : null}
      />
      <EntityCard
        icon={<ClipboardList className="h-5 w-5" />}
        label="Order"
        number={payment.order?.orderNumber ?? null}
        status={payment.order?.status ?? null}
        href={payment.order ? `/orders/${payment.order.id}` : null}
      />
      <EntityCard
        icon={<Briefcase className="h-5 w-5" />}
        label="Job"
        number={payment.job?.jobNumber ?? null}
        status={payment.job?.status ?? null}
        href={payment.job ? `/jobs/${payment.job.id}` : null}
      />
      <EntityCard
        icon={<Receipt className="h-5 w-5" />}
        label="Invoice"
        number={payment.invoice?.invoiceNumber ?? null}
        status={payment.invoice?.status ?? null}
        href={null}
      />
    </div>
  );
}
