"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Download, CheckCircle2, Clock, Package } from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Progress } from "@/src/components/ui/progress";
import { cn } from "@/src/lib/utils";

interface ClientDocument {
  id: string;
  name: string;
  url: string;
}

interface ClientOrder {
  id: string;
  orderNumber: string;
  jobType: string;
  propertyAddress: string;
  status: string;
  clientStatus: string;
  progressPercent: number;
  createdAt: string;
  completedAt?: string;
  documents: ClientDocument[];
}

const CLIENT_STATUS_LABEL: Record<string, { label: string; color: string }> = {
  in_progress: { label: "In Progress", color: "text-amber-600" },
  preparing: { label: "Preparing Documents", color: "text-blue-600" },
  ready: { label: "Ready for Delivery", color: "text-purple-600" },
  delivered: { label: "Delivered", color: "text-green-600" },
  complete: { label: "Complete", color: "text-green-600" },
};

function getPortalToken(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("token");
  if (fromUrl) {
    localStorage.setItem("portal_token", fromUrl);
    return fromUrl;
  }
  return localStorage.getItem("portal_token");
}

export default function ClientOrdersPage() {
  return (
    <Suspense>
      <ClientOrdersContent />
    </Suspense>
  );
}

function ClientOrdersContent() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = searchParams.get("token") ?? getPortalToken();
    if (!token) {
      setError("Session expired or invalid. Please request a new access link.");
      setLoading(false);
      return;
    }
    api
      .get<ClientOrder[]>(
        api.buildUrl("/api/client-portal/orders", { token }),
        { authRequired: false }
      )
      .then((res) => setOrders(Array.isArray(res.data) ? res.data : []))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load orders"))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const active = orders.filter((o) => !["delivered", "complete"].includes(o.clientStatus));
  const completed = orders.filter((o) => ["delivered", "complete"].includes(o.clientStatus));

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
          <Package className="h-10 w-10 text-zinc-300 mx-auto" />
          <p className="font-semibold text-zinc-700">Unable to load orders</p>
          <p className="text-sm text-zinc-500">{error}</p>
          <a
            href="/client-portal"
            className="inline-block mt-2 text-sm text-[#FF8401] hover:underline font-medium"
          >
            Request a new access link →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">My Orders</h1>
        <p className="text-sm text-zinc-500 mt-0.5">
          View the status and documents for your survey orders
        </p>
      </div>

      {/* Active orders */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-400 mb-4">
          Active Orders
        </h2>
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
          </div>
        ) : active.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-zinc-300 mx-auto mb-2" />
            <p className="text-sm text-zinc-500">No active orders right now</p>
          </div>
        ) : (
          <div className="space-y-4">
            {active.map((order) => {
              const statusConfig = CLIENT_STATUS_LABEL[order.clientStatus] ?? {
                label: order.clientStatus,
                color: "text-zinc-500",
              };
              return (
                <div
                  key={order.id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#FF8401]">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-zinc-400">·</span>
                        <span className="text-xs text-zinc-500">{order.jobType}</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-800 mt-0.5">
                        {order.propertyAddress}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                      <span className={cn("text-xs font-semibold", statusConfig.color)}>
                        {statusConfig.label}
                      </span>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Progress</span>
                      <span>{order.progressPercent}%</span>
                    </div>
                    <Progress value={order.progressPercent} className="h-2" />
                  </div>

                  <p className="text-xs text-zinc-400">
                    Ordered {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Completed orders */}
      {(loading || completed.length > 0) && (
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-400 mb-4">
            Completed Orders
          </h2>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {completed.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-zinc-700">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs text-zinc-400">·</span>
                        <span className="text-xs text-zinc-500">{order.jobType}</span>
                      </div>
                      <p className="text-sm text-zinc-600 mt-0.5">{order.propertyAddress}</p>
                      {order.completedAt && (
                        <p className="text-xs text-zinc-400 mt-0.5">
                          Completed {new Date(order.completedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <span className="flex items-center gap-1 text-xs font-semibold text-green-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete
                    </span>
                  </div>

                  {order.documents.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-zinc-100 flex flex-wrap gap-2">
                      {order.documents.map((doc) => (
                        <a
                          key={doc.id}
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-700 hover:border-[#FF8401] hover:text-[#FF8401] transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          {doc.name}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
