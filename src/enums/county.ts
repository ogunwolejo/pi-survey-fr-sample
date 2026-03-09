export const County = {
  COOK: "cook",
  DUPAGE: "dupage",
  WILL: "will",
  KANE: "kane",
  LAKE: "lake",
  MCHENRY: "mchenry",
  KENDALL: "kendall",
  DEKALB: "dekalb",
  KANKAKEE: "kankakee",
  IROQUOIS: "iroquois",
  LASALLE: "lasalle",
  GRUNDY: "grundy",
} as const;

export type County = (typeof County)[keyof typeof County];
