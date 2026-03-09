export const JobStatus = {
  UNASSIGNED: "unassigned",
  ASSIGNED: "assigned",
  IN_PROGRESS: "in_progress",
  FIELD_COMPLETE: "field_complete",
  READY_FOR_DRAFTING: "ready_for_drafting",
  DRAFTING: "drafting",
  DRAFTED: "drafted",
  PLS_REVIEW: "pls_review",
  AWAITING_CORRECTIONS: "awaiting_corrections",
  READY_FOR_DELIVERY: "ready_for_delivery",
  COMPLETE: "complete",
} as const;

export type JobStatusValue = (typeof JobStatus)[keyof typeof JobStatus];

export const JOB_STATUS_LABELS: Record<JobStatusValue, string> = {
  unassigned: "Unassigned",
  assigned: "Assigned",
  in_progress: "In Progress",
  field_complete: "Field Work Complete",
  ready_for_drafting: "Ready for Drafting",
  drafting: "Drafting",
  drafted: "Drafted",
  pls_review: "PLS Review",
  awaiting_corrections: "Awaiting Corrections",
  ready_for_delivery: "Ready for Delivery",
  complete: "Complete",
};
