export const StakingRequestStatus = {
  PENDING: "pending",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  TIMED_OUT: "timed_out",
} as const;

export type StakingRequestStatusValue =
  (typeof StakingRequestStatus)[keyof typeof StakingRequestStatus];
