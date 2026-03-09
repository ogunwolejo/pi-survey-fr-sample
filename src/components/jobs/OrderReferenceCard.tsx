"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Badge } from "@/src/components/ui/badge";
import { ExternalLink } from "lucide-react";

interface OrderReference {
  id: string;
  orderNumber: string;
  propertyAddressLine1?: string | null;
  propertyCity?: string | null;
  propertyState?: string | null;
  status?: string;
  surveyType?: string | null;
}

interface OrderReferenceCardProps {
  order: OrderReference;
  userRole: string;
  className?: string;
}

const ROLES_WITH_ORDER_LINK = new Set([
  "super_admin",
  "admin",
  "office_manager",
  "pls_reviewer",
  "shipping_admin",
]);

function formatAddress(order: OrderReference): string {
  return [order.propertyAddressLine1, order.propertyCity, order.propertyState]
    .filter(Boolean)
    .join(", ");
}

function formatSurveyType(type?: string | null): string {
  if (!type) return "";
  return type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, " ");
}

export function OrderReferenceCard({ order, userRole, className }: OrderReferenceCardProps) {
  const canLink = ROLES_WITH_ORDER_LINK.has(userRole);
  const address = formatAddress(order);

  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">Order Reference</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2">
          {canLink ? (
            <Link
              href={`/orders/${order.id}`}
              className="font-semibold text-primary hover:underline flex items-center gap-1"
            >
              {order.orderNumber}
              <ExternalLink className="h-3 w-3" />
            </Link>
          ) : (
            <span className="font-semibold">{order.orderNumber}</span>
          )}
          {order.status && (
            <Badge variant="secondary" className="text-xs">
              {order.status.replace(/_/g, " ")}
            </Badge>
          )}
        </div>
        {address && (
          <p className="text-sm text-muted-foreground">{address}</p>
        )}
        {order.surveyType && (
          <p className="text-xs text-muted-foreground">{formatSurveyType(order.surveyType)}</p>
        )}
      </CardContent>
    </Card>
  );
}
