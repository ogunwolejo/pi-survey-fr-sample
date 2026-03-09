export const QuoteStatus = {
  DRAFT: "draft",
  NEW: "new",
  PENDING_REVIEW: "pending_review",
  QUOTED: "quoted",
  SENT: "sent",
  ACCEPTED: "accepted",
  DECLINED: "declined",
  EXPIRED: "expired",
} as const;

export type QuoteStatusValue = (typeof QuoteStatus)[keyof typeof QuoteStatus];
