export const SUBDIVISION_STATUS = {
  RECORDED_PLAT: "recorded_plat",
  METES_AND_BOUNDS: "metes_and_bounds",
} as const;

export type SubdivisionStatus = (typeof SUBDIVISION_STATUS)[keyof typeof SUBDIVISION_STATUS];

export const SUBDIVISION_STATUS_OPTIONS = [
  { value: "recorded_plat", label: "Recorded Plat (Lot & Block)" },
  { value: "metes_and_bounds", label: "Metes & Bounds (Section Breakdown)" },
] as const;
