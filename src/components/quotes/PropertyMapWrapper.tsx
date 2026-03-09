"use client";

import dynamic from "next/dynamic";

const PropertyMapDynamic = dynamic(
  () => import("./PropertyMap").then((mod) => ({ default: mod.PropertyMap })),
  {
    ssr: false,
    loading: () => (
      <div className="h-[400px] w-full animate-pulse rounded-lg bg-muted flex items-center justify-center">
        <span className="text-sm text-muted-foreground">Loading map…</span>
      </div>
    ),
  }
);

interface PropertyMapWrapperProps {
  address: string;
  initialPosition?: { lat: number; lng: number } | null;
  onPositionChange?: (lat: number, lng: number) => void;
}

export function PropertyMapWrapper({ address, initialPosition, onPositionChange }: PropertyMapWrapperProps) {
  return (
    <div className="rounded-lg border border-border overflow-hidden h-[400px]">
      <PropertyMapDynamic address={address} initialPosition={initialPosition} onPositionChange={onPositionChange} />
    </div>
  );
}
