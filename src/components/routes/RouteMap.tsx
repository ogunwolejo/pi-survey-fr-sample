"use client";

import { APIProvider, Map, AdvancedMarker, InfoWindow, useMap } from "@vis.gl/react-google-maps";
import { useState, useMemo, useEffect, useRef } from "react";
import { Badge } from "@/src/components/ui/badge";

export interface MapJob {
  id: string;
  jobNumber: string;
  propertyLat: number | null;
  propertyLng: number | null;
  isAlta?: boolean;
  stakingRequired?: boolean;
  specialNotes?: string | null;
  internalDueDate?: string | null;
  order?: {
    propertyAddressLine1: string;
    propertyCity: string;
    orderNumber?: string;
  } | null;
}

interface RouteMapProps {
  jobs: MapJob[];
  selectedJobIds: string[];
  onToggleJob: (jobId: string) => void;
  userRole?: string;
}

/**
 * Imperative polyline drawn on the Google Map instance.
 * Manages its own google.maps.Polyline lifecycle — creates on mount,
 * updates path/options reactively, removes on unmount.
 */
function RoutePolyline({ path }: { path: google.maps.LatLngLiteral[] }) {
  const map = useMap();
  const polylineRef = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;

    if (!polylineRef.current) {
      polylineRef.current = new google.maps.Polyline({
        strokeColor: "#dc2626",
        strokeOpacity: 0.85,
        strokeWeight: 3,
        geodesic: true,
        map,
      });
    }

    polylineRef.current.setPath(path);

    return () => {
      polylineRef.current?.setMap(null);
      polylineRef.current = null;
    };
  }, [map, path]);

  return null;
}

function urgencyPin(job: MapJob): string {
  if (!job.internalDueDate) return "#94a3b8";
  const days = Math.ceil(
    (new Date(job.internalDueDate).getTime() - Date.now()) / 86400000
  );
  if (days < 2) return "#ef4444";
  if (days < 5) return "#f59e0b";
  return "#22c55e";
}

export function RouteMap({ jobs, selectedJobIds, onToggleJob, userRole }: RouteMapProps) {
  const [infoJobId, setInfoJobId] = useState<string | null>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY ?? "";
  const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID";

  const jobsWithCoords = jobs.filter(
    (j) => j.propertyLat !== null && j.propertyLng !== null
  );

  const center =
    jobsWithCoords.length > 0
      ? {
          lat: jobsWithCoords.reduce((sum, j) => sum + (j.propertyLat ?? 0), 0) / jobsWithCoords.length,
          lng: jobsWithCoords.reduce((sum, j) => sum + (j.propertyLng ?? 0), 0) / jobsWithCoords.length,
        }
      : { lat: 39.8283, lng: -98.5795 };

  const routePath = useMemo(() => {
    if (selectedJobIds.length < 2) return [];
    const lookup: Record<string, MapJob> = {};
    for (const j of jobs) lookup[j.id] = j;
    const path: google.maps.LatLngLiteral[] = [];
    for (const id of selectedJobIds) {
      const job = lookup[id];
      if (job?.propertyLat != null && job?.propertyLng != null) {
        path.push({ lat: job.propertyLat, lng: job.propertyLng });
      }
    }
    return path;
  }, [selectedJobIds, jobs]);

  const infoJob = infoJobId ? jobs.find((j) => j.id === infoJobId) : null;

  const isAdminView = userRole !== "crew_manager";

  if (!apiKey) {
    return (
      <div className="flex items-center justify-center h-full bg-muted/30 rounded-lg border border-dashed border-border">
        <div className="text-center">
          <p className="text-sm font-semibold text-muted-foreground">Map unavailable</p>
          <p className="text-xs text-muted-foreground mt-1">Set NEXT_PUBLIC_GOOGLE_MAPS_KEY</p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <Map
        mapId={mapId}
        defaultCenter={center}
        defaultZoom={10}
        className="w-full h-full rounded-lg"
        gestureHandling="greedy"
        disableDefaultUI={false}
      >
        {jobsWithCoords.map((job) => {
          const isSelected = selectedJobIds.includes(job.id);
          const pinColor = isSelected ? "#FF8401" : urgencyPin(job);
          const selectedIndex = selectedJobIds.indexOf(job.id);

          return (
            <AdvancedMarker
              key={job.id}
              position={{ lat: job.propertyLat!, lng: job.propertyLng! }}
              onClick={() => {
                setInfoJobId(job.id === infoJobId ? null : job.id);
              }}
            >
              <div
                className="flex items-center justify-center rounded-full border-2 border-white shadow-md cursor-pointer transition-transform hover:scale-110"
                style={{
                  backgroundColor: pinColor,
                  width: isSelected ? 32 : 24,
                  height: isSelected ? 32 : 24,
                  transform: isSelected ? "scale(1.1)" : undefined,
                }}
                title={job.jobNumber}
                onClick={() => onToggleJob(job.id)}
              >
                {isSelected && selectedIndex >= 0 ? (
                  <span className="text-white text-xs font-bold leading-none">
                    {selectedIndex + 1}
                  </span>
                ) : (
                  <div className="w-2 h-2 rounded-full bg-white/80" />
                )}
              </div>
            </AdvancedMarker>
          );
        })}

        {routePath.length >= 2 && <RoutePolyline path={routePath} />}

        {infoJob && infoJob.propertyLat !== null && infoJob.propertyLng !== null && (
          <InfoWindow
            position={{ lat: infoJob.propertyLat, lng: infoJob.propertyLng }}
            onCloseClick={() => setInfoJobId(null)}
          >
            <div className="p-1 min-w-[180px] space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-bold text-sm">{infoJob.jobNumber}</span>
                {infoJob.isAlta && (
                  <Badge variant="outline" className="text-[10px] py-0 px-1 text-purple-600 border-purple-300">
                    ALTA
                  </Badge>
                )}
                {infoJob.stakingRequired && (
                  <Badge variant="outline" className="text-[10px] py-0 px-1 text-orange-600 border-orange-300">
                    STAKING
                  </Badge>
                )}
              </div>
              <p className="text-xs text-gray-600">
                {infoJob.order
                  ? `${infoJob.order.propertyAddressLine1}, ${infoJob.order.propertyCity}`
                  : "No address"}
              </p>
              {isAdminView && infoJob.order && (
                <p className="text-xs text-gray-500">Order: {infoJob.order.orderNumber}</p>
              )}
              {infoJob.specialNotes && (
                <p className="text-xs text-amber-700 bg-amber-50 rounded px-1.5 py-0.5">
                  {infoJob.specialNotes}
                </p>
              )}
              <button
                type="button"
                className="w-full mt-1 rounded bg-primary text-white text-xs py-1 px-2 font-semibold"
                onClick={() => { onToggleJob(infoJob.id); setInfoJobId(null); }}
              >
                {selectedJobIds.includes(infoJob.id) ? "Remove from route" : "Add to route"}
              </button>
            </div>
          </InfoWindow>
        )}
      </Map>
    </APIProvider>
  );
}
