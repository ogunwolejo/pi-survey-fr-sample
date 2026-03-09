"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { Search, Loader2, AlertCircle, CheckCircle, MapPin } from "lucide-react";
import { Input } from "@/src/components/ui/input";
import type { OrderSearchResult } from "@/src/types/payment";

interface OrderSearchInputProps {
  query: string;
  onQueryChange: (q: string) => void;
  results: OrderSearchResult[];
  loading: boolean;
  error: string | null;
  onSelect: (order: OrderSearchResult) => void;
  disabled?: boolean;
}

export function OrderSearchInput({
  query,
  onQueryChange,
  results,
  loading,
  error,
  onSelect,
  disabled,
}: OrderSearchInputProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleClickOutside]);

  const showDropdown = open && query.length >= 2;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by order number, client name, or address..."
          value={query}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          disabled={disabled}
          className="pl-9 pr-9"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {showDropdown && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-lg max-h-72 overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!error && !loading && results.length === 0 && (
            <div className="px-3 py-4 text-center text-sm text-muted-foreground">
              No orders found
            </div>
          )}

          {results.map((order) => {
            const clientName = order.client
              ? `${order.client.firstName} ${order.client.lastName}`
              : "No client";
            const address = [order.propertyAddressLine1, order.propertyCity, order.propertyState]
              .filter(Boolean)
              .join(", ");

            return (
              <button
                key={order.id}
                type="button"
                className="w-full px-3 py-2.5 text-left hover:bg-accent transition-colors border-b last:border-b-0 flex items-start gap-3"
                onClick={() => {
                  onSelect(order);
                  setOpen(false);
                }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-sm">{order.orderNumber}</span>
                    {order.fullyPaid && (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                        <CheckCircle className="h-3 w-3" />
                        Paid
                      </span>
                    )}
                    {!order.canCollectPayment && !order.fullyPaid && (
                      <span className="text-xs text-muted-foreground">Not eligible</span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground truncate">{clientName}</div>
                  {address && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{address}</span>
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  {order.price != null && (
                    <div className="text-sm font-medium">
                      ${Number(order.price).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </div>
                  )}
                  {order.balanceRemaining > 0 && (
                    <div className="text-xs text-amber-600">
                      Bal: ${order.balanceRemaining.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
