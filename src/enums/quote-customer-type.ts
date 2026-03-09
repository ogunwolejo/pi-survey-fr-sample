export const QuoteCustomerType = {
  ATTORNEY_LAW_OFFICE: "attorney_law_office",
  INDIVIDUAL_HOMEOWNER: "individual_homeowner",
  REALTOR: "realtor",
  TITLE_COMPANY: "title_company",
  ENGINEERING_CONSTRUCTION: "engineering_construction",
  ARCHITECTURE_FIRM: "architecture_firm",
  GOVERNMENT_MUNICIPALITY: "government_municipality",
  OTHER: "other",
} as const;

export type QuoteCustomerType = (typeof QuoteCustomerType)[keyof typeof QuoteCustomerType];
