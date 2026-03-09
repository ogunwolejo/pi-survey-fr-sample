"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMapsLibrary,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";
import { MapPin, Eye } from "lucide-react";
import { Button } from "@/src/components/ui/button";

type MapMode = "satellite" | "roadmap" | "streetview";

export interface PropertyMapInnerProps {
  address: string;
  initialPosition?: { lat: number; lng: number } | null;
  onPositionChange?: (lat: number, lng: number) => void;
}

function PropertyMapInner({ address, initialPosition, onPositionChange }: PropertyMapInnerProps) {
  const geocodingLib = useMapsLibrary("geocoding");
  const [center, setCenter] = useState<google.maps.LatLngLiteral | null>(null);
  const [markerPos, setMarkerPos] = useState<google.maps.LatLngLiteral | null>(null);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  const [mode, setMode] = useState<MapMode>("satellite");
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initialPosition && !initializedRef.current) {
      setCenter(initialPosition);
      setMarkerPos(initialPosition);
      initializedRef.current = true;
      return;
    }

    if (!geocodingLib || !address) {
      setCenter(null);
      setMarkerPos(null);
      return;
    }

    if (initializedRef.current) return;

    setGeocodeError(null);
    const geocoder = new geocodingLib.Geocoder();
    geocoder.geocode({ address }, (results, status) => {
      if (status === "OK" && results?.[0]?.geometry.location) {
        const pos = results[0].geometry.location.toJSON();
        setCenter(pos);
        setMarkerPos(pos);
        initializedRef.current = true;
      } else {
        setGeocodeError("Could not locate this address on the map");
      }
    });
  }, [geocodingLib, address, initialPosition]);

  const handleDragEnd = useCallback(
    (e: google.maps.MapMouseEvent) => {
      const latLng = e.latLng;
      if (!latLng) return;
      const newPos = { lat: latLng.lat(), lng: latLng.lng() };
      setMarkerPos(newPos);
      onPositionChange?.(newPos.lat, newPos.lng);
    },
    [onPositionChange],
  );

  const handleMapClick = useCallback(
    (e: MapMouseEvent) => {
      if (mode === "streetview") return;
      const latLng = e.detail.latLng;
      if (!latLng) return;
      const newPos = { lat: latLng.lat, lng: latLng.lng };
      setMarkerPos(newPos);
      onPositionChange?.(newPos.lat, newPos.lng);
    },
    [mode, onPositionChange],
  );

  if (!address) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
        <MapPin className="h-6 w-6" />
        <p className="text-sm">Enter a property address to see the map</p>
      </div>
    );
  }

  if (geocodeError) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
        <MapPin className="h-6 w-6" />
        <p className="text-sm">{geocodeError}</p>
      </div>
    );
  }

  if (!center || !markerPos) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const apiKey = process.env["NEXT_PUBLIC_GOOGLE_MAPS_KEY"] ?? "";

  return (
    <div className="relative h-full w-full">
      {/* Mode toggle */}
      <div className="absolute top-3 left-3 z-10 flex gap-1.5">
        <Button
          size="sm"
          variant={mode === "satellite" ? "default" : "outline"}
          className="h-7 text-xs shadow-sm"
          onClick={() => setMode("satellite")}
        >
          Satellite
        </Button>
        <Button
          size="sm"
          variant={mode === "roadmap" ? "default" : "outline"}
          className="h-7 text-xs shadow-sm"
          onClick={() => setMode("roadmap")}
        >
          Map
        </Button>
        <Button
          size="sm"
          variant={mode === "streetview" ? "default" : "outline"}
          className="h-7 text-xs shadow-sm"
          onClick={() => setMode("streetview")}
        >
          <Eye className="h-3 w-3 mr-1" />
          Street View
        </Button>
      </div>

      {mode === "streetview" ? (
        <StaticStreetView position={markerPos} apiKey={apiKey} />
      ) : (
        <Map
          defaultCenter={center}
          center={center}
          defaultZoom={18}
          zoom={18}
          mapTypeId={mode}
          className="h-full w-full rounded-lg"
          gestureHandling="greedy"
          disableDefaultUI={false}
          onClick={handleMapClick}
        >
          <AdvancedMarker
            position={markerPos}
            draggable
            onDragEnd={handleDragEnd}
            title="Property location — drag to adjust"
          >
            <div className="flex flex-col items-center">
              <svg
                width="32"
                height="44"
                viewBox="0 0 32 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))" }}
              >
                <path
                  d="M16 0C7.163 0 0 7.163 0 16c0 12 16 28 16 28s16-16 16-28C32 7.163 24.837 0 16 0z"
                  fill="#DC2626"
                />
                <circle cx="16" cy="16" r="6" fill="white" />
              </svg>
            </div>
          </AdvancedMarker>
        </Map>
      )}
    </div>
  );
}

function StaticStreetView({
  position,
  apiKey,
}: {
  position: google.maps.LatLngLiteral;
  apiKey: string;
}) {
  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
        <Eye className="h-6 w-6" />
        <p className="text-sm">Street View unavailable — API key not configured</p>
      </div>
    );
  }

  const src = `https://maps.googleapis.com/maps/api/streetview?size=800x400&location=${position.lat},${position.lng}&fov=90&heading=0&pitch=0&key=${apiKey}`;

  return (
    <div className="h-full w-full relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Street View of the property"
        className="h-full w-full object-cover rounded-lg"
        onError={(e) => {
          const target = e.currentTarget;
          target.style.display = "none";
          const fallback = target.nextElementSibling as HTMLElement | null;
          if (fallback) fallback.style.display = "flex";
        }}
      />
      <div
        className="flex-col items-center justify-center h-full text-muted-foreground gap-2 absolute inset-0"
        style={{ display: "none" }}
      >
        <Eye className="h-6 w-6" />
        <p className="text-sm">Street View not available for this location</p>
      </div>
    </div>
  );
}

export interface PropertyMapProps {
  address: string;
  initialPosition?: { lat: number; lng: number } | null;
  onPositionChange?: (lat: number, lng: number) => void;
}

export function PropertyMap({ address, initialPosition, onPositionChange }: PropertyMapProps) {
  const apiKey = process.env["NEXT_PUBLIC_GOOGLE_MAPS_KEY"];

  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
        <MapPin className="h-6 w-6" />
        <p className="text-sm">Map unavailable — API key not configured</p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={apiKey}>
      <PropertyMapInner address={address} initialPosition={initialPosition} onPositionChange={onPositionChange} />
    </APIProvider>
  );
}
