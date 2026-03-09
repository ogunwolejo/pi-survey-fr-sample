import type { PaymentStatusValue } from "@/src/enums/payment-status";

export interface PaymentListItem {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  amount: number;
  baseAmount: number | null;
  taxAmount: number | null;
  processingFee: number | null;
  paymentMethod: string;
  cardBrand: string | null;
  cardLastFour: string | null;
  status: PaymentStatusValue;
  paymentSource: string;
  paymentType: string | null;
  quoteNumber: string | null;
  quoteId: string | null;
  orderNumber: string | null;
  orderId: string | null;
  jobNumber: string | null;
  jobId: string | null;
  invoiceNumber: string | null;
  invoiceId: string | null;
  balanceRemaining: number | null;
  clientName: string | null;
  recordedBy: { id: string; name: string } | null;
  createdAt: string;
}

export interface OrderSearchResult {
  id: string;
  orderNumber: string;
  status: string;
  price: number | null;
  amountPaid: number;
  balanceRemaining: number;
  surveyType: string;
  propertyAddressLine1: string | null;
  propertyCity: string | null;
  propertyState: string | null;
  client: { id: string; firstName: string; lastName: string } | null;
  quote: { id: string; quoteNumber: string; status: string } | null;
  jobs: { id: string; jobNumber: string; status: string }[];
  canCollectPayment: boolean;
  fullyPaid: boolean;
}

export interface PaymentDetail {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  amount: number;
  baseAmount: number | null;
  taxAmount: number | null;
  processingFee: number | null;
  convenienceFee: number | null;
  creditCardFee: number | null;
  paymentMethod: string;
  cardBrand: string | null;
  cardLastFour: string | null;
  checkNumber: string | null;
  bankName: string | null;
  transactionId: string | null;
  quickbooksPaymentId: string | null;
  status: PaymentStatusValue;
  paymentSource: string;
  paymentType: string | null;
  notes: string | null;
  recordedBy: { id: string; name: string; email: string } | null;
  createdAt: string;
  completedAt: string | null;
  failedAt: string | null;
  failureReason: string | null;

  quote: { id: string; quoteNumber: string; status: string } | null;
  order: {
    id: string;
    orderNumber: string;
    status: string;
    price: number;
    amountPaid: number;
    balanceRemaining: number;
  } | null;
  job: { id: string; jobNumber: string; status: string } | null;
  invoice: {
    id: string;
    invoiceNumber: string;
    quickbooksInvoiceId: string | null;
    status: string;
  } | null;

  relatedPayments: RelatedPayment[];
  fullyPaid: boolean;
  orderTotalPaid: number;
  orderPrice: number;
}

export interface RelatedPayment {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  amount: number;
  paymentMethod: string;
  status: PaymentStatusValue;
  paymentType: string | null;
  invoice: { invoiceNumber: string } | null;
}

export interface PaymentSummary {
  totalCollectedThisMonth: number;
  totalOutstandingBalance: number;
  paymentsThisWeek: number;
  averagePaymentAmount: number;
}

export interface OrderPaymentInfo {
  orderId: string;
  orderNumber: string;
  price: number;
  amountPaid: number;
  balanceRemaining: number;
  fullyPaid: boolean;
  canCollectPayment: boolean;
  payments: PaymentListItem[];
}

export interface JobPaymentInfo extends OrderPaymentInfo {
  jobId: string;
  jobNumber: string;
}

export interface CollectQBResponse {
  invoiceId: string;
  invoiceNumber: string;
  quickbooksInvoiceId: string;
  paymentUrl: string;
  amount: number;
  reused: boolean;
}

export interface CollectCheckResponse {
  id: string;
  paymentNumber: string;
  amount: number;
  paymentMethod: string;
  checkNumber: string;
  status: string;
  balanceRemaining: number;
  fullyPaid: boolean;
}
