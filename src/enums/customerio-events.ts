export const CustomerIoEvents = {
  QUOTE_SENT: "quote_sent",
  QUOTE_ACCEPTED: "quote_accepted",
  QUOTE_FOLLOW_UP: "quote_follow_up",
  ORDER_CONFIRMED: "order_confirmed",
  PAYMENT_RECEIVED: "payment_received",
  PAYMENT_REMINDER: "payment_reminder",
  ABANDONMENT_RECOVERY: "abandonment_recovery",
  DELIVERY_EMAIL: "delivery_email",
  OVERDUE_30: "overdue_30",
  OVERDUE_60: "overdue_60",
  OVERDUE_90: "overdue_90",
  MAGIC_LINK_SENT: "magic_link_sent",
  INVITATION_SENT: "invitation_sent",
} as const;

export type CustomerIoEventName =
  (typeof CustomerIoEvents)[keyof typeof CustomerIoEvents];
