export const DRIVEWAY_TYPE = {
  STANDARD_STRAIGHT: "standard_straight",
  U_SHAPED_HORSESHOE: "u_shaped_horseshoe",
  LONG_CURVED: "long_curved",
  NONE: "none",
} as const;

export type DrivewayType = (typeof DRIVEWAY_TYPE)[keyof typeof DRIVEWAY_TYPE];

export const DRIVEWAY_TYPE_OPTIONS = [
  { value: "standard_straight", label: "Standard / Straight" },
  { value: "u_shaped_horseshoe", label: "U-Shaped / Horseshoe" },
  { value: "long_curved", label: "Long / Curved" },
  { value: "none", label: "None" },
] as const;
