export const DeliveryChecklistStatus = {
  NOT_STARTED: "not_started",
  IN_PROGRESS: "in_progress",
  COMPLETE: "complete",
} as const;

export const DeliveryTrackingStatus = {
  PREPARING: "preparing",
  EMAIL_SENT: "email_sent",
  SHIPPING_LABEL_PRINTED: "shipping_label_printed",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
} as const;

export type DeliveryChecklistStatusValue =
  (typeof DeliveryChecklistStatus)[keyof typeof DeliveryChecklistStatus];
export type DeliveryTrackingStatusValue =
  (typeof DeliveryTrackingStatus)[keyof typeof DeliveryTrackingStatus];
