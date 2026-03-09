"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import { CreditCard, Landmark, FileText } from "lucide-react";
import { DataTable } from "@/src/components/shared/DataTable";
import { StatusBadge } from "@/src/components/shared/StatusBadge";
import type { PaymentListItem } from "@/src/types/payment";

function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function MethodIcon({ method }: { method: string }) {
  switch (method) {
    case "credit_card":
      return <CreditCard className="h-3.5 w-3.5 text-blue-500" />;
    case "ach":
      return <Landmark className="h-3.5 w-3.5 text-violet-500" />;
    case "check":
      return <FileText className="h-3.5 w-3.5 text-amber-600" />;
    default:
      return null;
  }
}

function methodLabel(method: string, brand?: string | null, last4?: string | null): string {
  const labels: Record<string, string> = {
    credit_card: "Card",
    ach: "ACH",
    check: "Check",
    cash: "Cash",
    other: "Other",
  };
  let label = labels[method] ?? method;
  if (method === "credit_card" && brand) {
    label = brand;
    if (last4) label += ` ••${last4}`;
  }
  return label;
}

interface PaymentTableProps {
  data: PaymentListItem[];
  loading: boolean;
  onRowClick?: (id: string) => void;
}

export function PaymentTable({ data, loading, onRowClick }: PaymentTableProps) {
  const columns = useMemo<ColumnDef<PaymentListItem>[]>(
    () => [
      {
        accessorKey: "paymentNumber",
        header: "Payment #",
        cell: ({ row }) => (
          <span className="font-mono text-sm font-medium">
            {row.original.paymentNumber}
          </span>
        ),
      },
      {
        accessorKey: "paymentDate",
        header: "Date",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {formatDate(row.original.paymentDate)}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {formatCurrency(Number(row.original.amount))}
          </span>
        ),
      },
      {
        accessorKey: "paymentMethod",
        header: "Method",
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <MethodIcon method={row.original.paymentMethod} />
            <span className="text-sm">
              {methodLabel(
                row.original.paymentMethod,
                row.original.cardBrand,
                row.original.cardLastFour,
              )}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "entities",
        header: "Linked To",
        cell: ({ row }) => {
          const { orderNumber, orderId, jobNumber, jobId } = row.original;
          return (
            <div className="flex flex-col gap-0.5 text-xs">
              {orderNumber && orderId && (
                <Link
                  href={`/orders/${orderId}`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {orderNumber}
                </Link>
              )}
              {jobNumber && jobId && (
                <Link
                  href={`/jobs/${jobId}`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {jobNumber}
                </Link>
              )}
            </div>
          );
        },
      },
      {
        id: "invoice",
        header: "Invoice",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.invoiceNumber ?? "—"}
          </span>
        ),
      },
      {
        id: "balance",
        header: "Balance",
        cell: ({ row }) => (
          <span className="text-sm tabular-nums">
            {row.original.balanceRemaining != null
              ? formatCurrency(row.original.balanceRemaining)
              : "—"}
          </span>
        ),
      },
      {
        id: "recordedBy",
        header: "Recorded By",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground truncate max-w-[120px] block">
            {row.original.recordedBy?.name ?? "—"}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      loading={loading}
      onRowClick={onRowClick ? (row) => onRowClick(row.id) : undefined}
    />
  );
}
