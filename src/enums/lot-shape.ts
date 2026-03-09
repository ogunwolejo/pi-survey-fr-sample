export const LOT_SHAPE = {
  REGULAR_RECTANGULAR: "regular_rectangular",
  IRREGULAR: "irregular",
  MANY_SIDED: "many_sided",
  CURVED_BOUNDARY: "curved_boundary",
} as const;

export type LotShape = (typeof LOT_SHAPE)[keyof typeof LOT_SHAPE];

export const LOT_SHAPE_OPTIONS = [
  { value: "regular_rectangular", label: "Regular / Rectangular" },
  { value: "irregular", label: "Irregular" },
  { value: "many_sided", label: "Many-Sided" },
  { value: "curved_boundary", label: "Curved Boundary" },
] as const;
