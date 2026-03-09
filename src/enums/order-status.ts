export const OrderStatus = {
  DRAFT: "draft",
  NEW: "new",
  PENDING_REVIEW: "pending_review",
  PENDING_CONTRACT: "pending_contract",
  PENDING_PAYMENT: "pending_payment",
  RESEARCH_QUEUED: "research_queued",
  RESEARCH_IN_PROGRESS: "research_in_progress",
  RESEARCH_COMPLETE: "research_complete",
  READY_FOR_FIELD: "ready_for_field",
} as const;

export type OrderStatusValue = (typeof OrderStatus)[keyof typeof OrderStatus];
