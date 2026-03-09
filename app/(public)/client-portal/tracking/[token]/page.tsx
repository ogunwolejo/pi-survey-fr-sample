"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Mail,
  Truck,
  Package,
  PackageCheck,
  ExternalLink,
  Download,
} from "lucide-react";
import { api } from "@/src/lib/api-client";
import { Skeleton } from "@/src/components/ui/skeleton";
import { cn } from "@/src/lib/utils";

interface TrackingEvent {
  id: string;
  event: string;
  description?: string;
  occurredAt: string;
}

interface TrackingDocument {
  id: string;
  name: string;
  url: string;
}

interface TrackingData {
  jobNumber: string;
  orderNumber: string;
  recipientName: string;
  status: "preparing" | "email_sent" | "shipped" | "delivered";
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
  events: TrackingEvent[];
  documents: TrackingDocument[];
}

const STEPS = [
  { key: "preparing", label: "Preparing", icon: Package },
  { key: "email_sent", label: "Email Sent", icon: Mail },
  { key: "shipped", label: "Shipped", icon: Truck },
  { key: "delivered", label: "Delivered", icon: PackageCheck },
] as const;

type StepKey = typeof STEPS[number]["key"];

const STATUS_ORDER: StepKey[] = ["preparing", "email_sent", "shipped", "delivered"];

function getStepIndex(status: string): number {
  return STATUS_ORDER.indexOf(status as StepKey);
}

export default function DeliveryTrackingPage() {
  const params = useParams<{ token: string }>();
  const [data, setData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.token) return;
    api
      .get<TrackingData>(`/api/portal/tracking/${params.token}`, { authRequired: false })
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load tracking info"))
      .finally(() => setLoading(false));
  }, [params.token]);

  const currentStep = data ? getStepIndex(data.status) : -1;

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Brand header */}
      <header className="bg-[#FF8401]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 bg-white/20 rounded-lg shrink-0">
            <span className="text-white font-bold text-lg leading-none select-none">π</span>
          </div>
          <div>
            <div className="text-white font-bold text-lg leading-tight">Pi Surveying</div>
            <div className="text-orange-100 text-xs">Document Delivery Tracking</div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-xl p-6 text-center space-y-2">
            <p className="font-semibold text-red-700">Tracking link invalid or expired</p>
            <p className="text-sm text-zinc-500">{error}</p>
          </div>
        ) : data ? (
          <>
            {/* Order summary card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400 mb-1">
                    Delivery Tracking
                  </p>
                  <h1 className="text-2xl font-bold text-zinc-900">
                    Order {data.orderNumber}
                  </h1>
                  <p className="text-sm text-zinc-500 mt-0.5">
                    Job #{data.jobNumber} · {data.recipientName}
                  </p>
                </div>
                {data.estimatedDelivery && (
                  <div className="text-right">
                    <p className="text-xs text-zinc-400">Est. Delivery</p>
                    <p className="text-sm font-semibold text-zinc-700">
                      {new Date(data.estimatedDelivery).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>

              {data.carrier && data.trackingNumber && (
                <div className="mt-4 pt-4 border-t border-zinc-100 flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <p className="text-xs text-zinc-400">Carrier</p>
                    <p className="text-sm font-bold uppercase tracking-wider text-zinc-800">
                      {data.carrier}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">Tracking #</p>
                    <p className="font-mono text-sm font-semibold text-zinc-800">
                      {data.trackingNumber}
                    </p>
                  </div>
                  {data.trackingUrl && (
                    <a
                      href={data.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF8401] text-white text-xs font-semibold rounded-lg hover:bg-[#e67700] transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Track on {data.carrier}
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Progress stepper */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-zinc-700 mb-6">Delivery Progress</h2>
              <div className="relative">
                {/* Connector line */}
                <div className="absolute top-5 left-5 right-5 h-0.5 bg-zinc-200">
                  <div
                    className="h-full bg-[#FF8401] transition-all duration-700"
                    style={{
                      width: currentStep >= 0
                        ? `${(currentStep / (STEPS.length - 1)) * 100}%`
                        : "0%",
                    }}
                  />
                </div>
                <ol className="relative grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const done = idx <= currentStep;
                    const active = idx === currentStep;
                    return (
                      <li key={step.key} className="flex flex-col items-center gap-2 text-center">
                        <div
                          className={cn(
                            "relative z-10 w-10 h-10 rounded-full flex items-center justify-center transition-all",
                            done
                              ? "bg-[#FF8401] shadow-md shadow-orange-200"
                              : "bg-zinc-100 border border-zinc-200",
                            active && "ring-2 ring-[#FF8401] ring-offset-2"
                          )}
                        >
                          {done ? (
                            idx < currentStep ? (
                              <CheckCircle2 className="h-5 w-5 text-white" />
                            ) : (
                              <Icon className="h-5 w-5 text-white" />
                            )
                          ) : (
                            <Circle className="h-5 w-5 text-zinc-400" />
                          )}
                        </div>
                        <span
                          className={cn(
                            "text-xs font-medium",
                            done ? "text-[#FF8401]" : "text-zinc-400"
                          )}
                        >
                          {step.label}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Timeline events */}
            {data.events.length > 0 && (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
                <h2 className="text-sm font-semibold text-zinc-700 mb-4">Timeline</h2>
                <ol className="space-y-4">
                  {data.events.map((event, idx) => (
                    <li key={event.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={cn(
                            "w-2.5 h-2.5 rounded-full mt-1.5 shrink-0",
                            idx === 0 ? "bg-[#FF8401]" : "bg-zinc-300"
                          )}
                        />
                        {idx < data.events.length - 1 && (
                          <div className="w-px flex-1 bg-zinc-200 mt-1" />
                        )}
                      </div>
                      <div className="pb-4 min-w-0">
                        <p className="text-sm font-medium text-zinc-900">{event.event}</p>
                        {event.description && (
                          <p className="text-xs text-zinc-500 mt-0.5">{event.description}</p>
                        )}
                        <p className="text-xs text-zinc-400 mt-1">
                          {new Date(event.occurredAt).toLocaleString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Documents */}
            {data.documents.length > 0 && (
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm">
                <h2 className="text-sm font-semibold text-zinc-700 mb-4">Documents</h2>
                <div className="space-y-2">
                  {data.documents.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 rounded-lg border border-zinc-200 hover:border-[#FF8401] hover:bg-orange-50 transition-colors group"
                    >
                      <Download className="h-4 w-4 text-zinc-400 group-hover:text-[#FF8401]" />
                      <span className="text-sm font-medium text-zinc-700 group-hover:text-[#FF8401]">
                        {doc.name}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </main>

      <footer className="border-t border-zinc-200 py-6 mt-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center text-xs text-zinc-400 space-y-1">
          <p>© {new Date().getFullYear()} Pi Surveying. All rights reserved.</p>
          <p>
            Questions?{" "}
            <a href="mailto:info@pisurveying.com" className="text-[#FF8401] hover:underline">
              info@pisurveying.com
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
