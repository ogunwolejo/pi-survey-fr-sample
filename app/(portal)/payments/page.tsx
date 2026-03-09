"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus } from "lucide-react";

import { usePaymentList, usePaymentSummary } from "@/src/hooks/usePayments";
import { usePaymentSocket } from "@/src/hooks/usePaymentSocket";
import { PaymentTable } from "@/src/components/payments/PaymentTable";
import { PaymentMetrics } from "@/src/components/payments/PaymentMetrics";
import { CollectPaymentDialog } from "@/src/components/payments/CollectPaymentDialog";
import { Input } from "@/src/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Button } from "@/src/components/ui/button";

export default function PaymentsPage() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState("");
  const [methodFilter, setMethodFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [collectOpen, setCollectOpen] = useState(false);

  const paymentList = usePaymentList(25);
  const summary = usePaymentSummary();

  const applyFilters = useCallback(() => {
    paymentList.setFilters({
      search: searchInput || undefined,
      payment_method: methodFilter || undefined,
      status: statusFilter || undefined,
      source: sourceFilter || undefined,
    });
    paymentList.setPage(1);
  }, [searchInput, methodFilter, statusFilter, sourceFilter, paymentList]);

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setMethodFilter("");
    setStatusFilter("");
    setSourceFilter("");
    paymentList.setFilters({});
    paymentList.setPage(1);
  }, [paymentList]);

  usePaymentSocket({
    dashboard: true,
    onPaymentCreated: () => {
      paymentList.refetch();
      summary.refetch();
    },
    onStatusChanged: () => {
      paymentList.refetch();
      summary.refetch();
    },
    onBalanceUpdated: () => {
      paymentList.refetch();
      summary.refetch();
    },
  });

  const handleRowClick = useCallback(
    (id: string) => router.push(`/payments/${id}`),
    [router],
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") applyFilters();
  };

  const hasFilters = !!(searchInput || methodFilter || statusFilter || sourceFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payments</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track all payment records across orders and jobs
          </p>
        </div>
        <Button onClick={() => setCollectOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Collect Payment
        </Button>
      </div>

      <CollectPaymentDialog
        open={collectOpen}
        onOpenChange={setCollectOpen}
        onSuccess={() => {
          paymentList.refetch();
          summary.refetch();
        }}
      />

      <PaymentMetrics data={summary.data} loading={summary.loading} />

      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px] max-w-sm">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search payments, orders, jobs..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="pl-9"
              />
            </div>
          </div>

          <Select value={methodFilter} onValueChange={setMethodFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="credit_card">Card</SelectItem>
              <SelectItem value="ach">ACH</SelectItem>
              <SelectItem value="check">Check</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
              <SelectItem value="voided">Voided</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="quickbooks_payments">QuickBooks</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={applyFilters} size="sm">
            Apply
          </Button>
          {hasFilters && (
            <Button onClick={clearFilters} variant="ghost" size="sm">
              Clear
            </Button>
          )}
        </div>

        <PaymentTable
          data={paymentList.data}
          loading={paymentList.loading}
          onRowClick={handleRowClick}
        />

        {paymentList.total > paymentList.limit && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(paymentList.page - 1) * paymentList.limit + 1}–
              {Math.min(paymentList.page * paymentList.limit, paymentList.total)} of{" "}
              {paymentList.total}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={paymentList.page <= 1}
                onClick={() => paymentList.setPage(paymentList.page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  paymentList.page * paymentList.limit >= paymentList.total
                }
                onClick={() => paymentList.setPage(paymentList.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {!paymentList.loading && paymentList.data.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No payments recorded yet</p>
        </div>
      )}
    </div>
  );
}
