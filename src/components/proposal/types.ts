export interface ProposalData {
  quote: {
    id: string;
    quoteNumber: string;
    propertyAddress: string;
    surveyType: string;
    price: number;
    priceBreakdown: { description: string; amount: number }[] | null;
    estimatedTimeframe: string | null;
    country: string;
  };
  client: { name: string; email: string };
  payment: {
    required: boolean;
    terms: string;
    depositPercentage: number;
    depositAmount: number;
    processingFee: { cardRate: number; achRate: number };
  };
  proposal: {
    companyName: string;
    companyPhone: string;
    companyEmail: string;
    companyAddress: string;
    termsAndConditions: string;
  };
  token: { expiresAt: string; alreadyAccepted: boolean };
}
