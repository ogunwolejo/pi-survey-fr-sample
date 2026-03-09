"use client";

import { useEffect } from "react";
import { Input } from "@/src/components/ui/input";
import {
  useGooglePlacesAutocomplete,
  type ParsedAddress,
} from "@/src/hooks/useGooglePlacesAutocomplete";
import { cn } from "@/src/lib/utils";

interface AddressAutocompleteProps
  extends Omit<React.ComponentProps<"input">, "ref"> {
  onPlaceSelect: (address: ParsedAddress) => void;
  countryRestriction?: string | string[];
}

/**
 * Radix Dialog sets `pointer-events: none` on `<body>` via inline style.
 * Google's `.pac-container` is a direct child of `<body>` and inherits this,
 * making autocomplete suggestions unclickable inside modals.
 *
 * Fix 1: MutationObserver sets `pointer-events: auto !important` as an
 *   inline style on every `.pac-container` the moment it's added to the DOM.
 *
 * Fix 2: Capture-phase `focusin` listener prevents Radix's FocusScope from
 *   yanking focus away from pac-items if they ever become focusable.
 */
function usePacContainerFocusFix() {
  useEffect(() => {
    function stopFocusForPac(e: FocusEvent) {
      if ((e.target as HTMLElement)?.closest?.(".pac-container")) {
        e.stopPropagation();
      }
    }
    document.addEventListener("focusin", stopFocusForPac, true);
    return () => {
      document.removeEventListener("focusin", stopFocusForPac, true);
    };
  }, []);

  useEffect(() => {
    function forcePacPointerEvents(pac: HTMLElement) {
      pac.style.setProperty("pointer-events", "auto", "important");
      pac.style.setProperty("z-index", "99999", "important");
    }

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (
            node instanceof HTMLElement &&
            node.classList.contains("pac-container")
          ) {
            forcePacPointerEvents(node);
          }
        }
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    document.querySelectorAll<HTMLElement>(".pac-container").forEach(forcePacPointerEvents);

    return () => observer.disconnect();
  }, []);
}

export function AddressAutocomplete({
  onPlaceSelect,
  countryRestriction = "us",
  className,
  ...inputProps
}: AddressAutocompleteProps) {
  const { inputRef } = useGooglePlacesAutocomplete({
    onPlaceSelect,
    countryRestriction,
  });

  usePacContainerFocusFix();

  return (
    <Input
      ref={inputRef}
      className={cn(className)}
      autoComplete="off"
      {...inputProps}
    />
  );
}

export type { ParsedAddress };
