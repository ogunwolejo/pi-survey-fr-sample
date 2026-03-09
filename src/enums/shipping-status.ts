export const ShippingTaskStatus = {
  PENDING: "pending",
  READY_TO_SHIP: "ready_to_ship",
  SHIPPED: "shipped",
} as const;

export type ShippingTaskStatusValue =
  (typeof ShippingTaskStatus)[keyof typeof ShippingTaskStatus];
