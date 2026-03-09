export const WATER_FEATURES = {
  NONE: "none",
  POND_WITHIN_LOT: "pond_within_lot",
  BOUNDARY_WATER: "boundary_water",
} as const;

export type WaterFeatures = (typeof WATER_FEATURES)[keyof typeof WATER_FEATURES];

export const WATER_FEATURES_OPTIONS = [
  { value: "none", label: "None" },
  { value: "pond_within_lot", label: "Pond Within Lot" },
  { value: "boundary_water", label: "Boundary Water (River / Lake / Pond)" },
] as const;
