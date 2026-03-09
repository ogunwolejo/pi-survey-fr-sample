export const ResearchDocumentType = {
  PLAT_OF_SUBDIVISION: "plat_of_subdivision",
  SIDWELL_MAP: "sidwell_map",
  TITLE_COMMITMENT: "title_commitment",
  RECORDED_DEED: "recorded_deed",
  LEGAL_DESCRIPTION: "legal_description",
  CERTIFICATE_OF_CORRECTION: "certificate_of_correction",
  ORDER_FORM: "order_form",
  OTHER: "other",
} as const;

export type ResearchDocumentTypeValue =
  (typeof ResearchDocumentType)[keyof typeof ResearchDocumentType];

export const RESEARCH_DOC_TYPE_LABELS: Record<ResearchDocumentTypeValue, string> = {
  plat_of_subdivision: "Plat of Subdivision (POS)",
  sidwell_map: "Sidwell Map (County Tax Map)",
  title_commitment: "Title Commitment",
  recorded_deed: "Recorded Deed / Vesting Deed",
  legal_description: "Legal Description",
  certificate_of_correction: "Certificate of Correction",
  order_form: "Order Form",
  other: "Other",
};

export const REQUIRED_RESEARCH_DOC_TYPES: ResearchDocumentTypeValue[] = [
  "plat_of_subdivision",
  "sidwell_map",
  "title_commitment",
  "recorded_deed",
  "legal_description",
  "certificate_of_correction",
  "order_form",
];
