"use client";

import { useState, useEffect, useRef } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { Eye } from "lucide-react";

interface StreetViewPanoramaProps {
  position: google.maps.LatLngLiteral;
  heading?: number;
  pitch?: number;
}

export function StreetViewPanorama({ position, heading = 0, pitch = 0 }: StreetViewPanoramaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const streetViewLib = useMapsLibrary("streetView");
  const panoramaRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!streetViewLib || !containerRef.current) return;

    setHasError(false);

    const panorama = new google.maps.StreetViewPanorama(containerRef.current, {
      position,
      pov: { heading, pitch },
      visible: true,
    });

    panoramaRef.current = panorama;

    const service = new google.maps.StreetViewService();
    service.getPanorama({ location: position, radius: 50 }, (_data, status) => {
      if (status !== "OK") {
        setHasError(true);
        panorama.setVisible(false);
      }
    });

    return () => {
      panorama.setVisible(false);
      panoramaRef.current = null;
    };
  }, [streetViewLib, position, heading, pitch]);

  if (hasError) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
        <Eye className="h-6 w-6" />
        <p className="text-sm">Street View not available for this location</p>
      </div>
    );
  }

  return <div ref={containerRef} className="h-full w-full rounded-lg" />;
}
