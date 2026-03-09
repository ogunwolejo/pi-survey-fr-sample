"use client";

import { useEffect, useRef, useCallback, useState } from "react";

declare global {
  interface Window {
    google?: typeof google;
    __googleMapsCallback?: () => void;
    __googleMapsLoading?: boolean;
    __googleMapsLoaded?: boolean;
  }
}

export interface ParsedAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  country: string;
}

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  // Accept maps already loaded by @vis.gl/react-google-maps or by a prior call
  if (window.google?.maps?.places) {
    window.__googleMapsLoaded = true;
    return Promise.resolve();
  }

  if (window.__googleMapsLoading) {
    return new Promise((resolve) => {
      const check = setInterval(() => {
        if (window.__googleMapsLoaded) {
          clearInterval(check);
          resolve();
        }
      }, 100);
    });
  }

  window.__googleMapsLoading = true;

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      window.__googleMapsLoaded = true;
      window.__googleMapsLoading = false;
      resolve();
    };
    script.onerror = () => {
      window.__googleMapsLoading = false;
      reject(new Error("Failed to load Google Maps script"));
    };
    document.head.appendChild(script);
  });
}

function parseAddressComponents(
  components: google.maps.GeocoderAddressComponent[]
): ParsedAddress {
  const get = (type: string) =>
    components.find((c) => c.types.includes(type))?.long_name ?? "";
  const getShort = (type: string) =>
    components.find((c) => c.types.includes(type))?.short_name ?? "";

  const streetNumber = get("street_number");
  const route = get("route");
  const street = [streetNumber, route].filter(Boolean).join(" ");

  return {
    street,
    city:
      get("locality") ||
      get("sublocality_level_1") ||
      get("administrative_area_level_3"),
    state: getShort("administrative_area_level_1"),
    zip: get("postal_code"),
    county: get("administrative_area_level_2").replace(/ County$/i, ""),
    country: getShort("country"),
  };
}

interface UseGooglePlacesAutocompleteOptions {
  onPlaceSelect: (address: ParsedAddress) => void;
  countryRestriction?: string | string[];
}

export function useGooglePlacesAutocomplete({
  onPlaceSelect,
  countryRestriction = "us",
}: UseGooglePlacesAutocompleteOptions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const listenerRef = useRef<google.maps.MapsEventListener | null>(null);
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const [ready, setReady] = useState(false);

  onPlaceSelectRef.current = onPlaceSelect;

  const initAutocomplete = useCallback(() => {
    const input = inputRef.current;
    if (!input || !window.google?.maps?.places) return;

    if (autocompleteRef.current) return;

    const autocomplete = new google.maps.places.Autocomplete(input, {
      componentRestrictions: {
        country: Array.isArray(countryRestriction)
          ? countryRestriction
          : [countryRestriction],
      },
      fields: ["address_components", "formatted_address"],
      types: ["address"],
    });

    listenerRef.current = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (place.address_components) {
        const parsed = parseAddressComponents(place.address_components);
        onPlaceSelectRef.current(parsed);
      }
    });

    autocompleteRef.current = autocomplete;
    setReady(true);
  }, [countryRestriction]);

  useEffect(() => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
    if (!apiKey) return;

    loadGoogleMapsScript(apiKey).then(initAutocomplete).catch(console.error);
  }, [initAutocomplete]);

  useEffect(() => {
    return () => {
      if (listenerRef.current) {
        google.maps.event.removeListener(listenerRef.current);
      }
      autocompleteRef.current = null;
    };
  }, []);

  return { inputRef, ready };
}
