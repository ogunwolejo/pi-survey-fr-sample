export const VEGETATION_DENSITY = {
  MINIMAL: "minimal",
  MODERATE: "moderate",
  DENSE_OBSTRUCTIVE: "dense_obstructive",
} as const;

export type VegetationDensity = (typeof VEGETATION_DENSITY)[keyof typeof VEGETATION_DENSITY];

export const VEGETATION_DENSITY_OPTIONS = [
  { value: "minimal", label: "Minimal" },
  { value: "moderate", label: "Moderate" },
  { value: "dense_obstructive", label: "Dense / Obstructive" },
] as const;
