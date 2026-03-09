export const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  office_manager: "Office Manager",
  crew_manager: "Crew Manager",
  pls_reviewer: "PLS Reviewer",
  pls_assistant: "PLS Assistant",
  field_crew: "Field Crew",
  drafter: "Drafter",
  shipping_admin: "Shipping Admin",
};

export const TEAM_OPTIONS: { value: string; label: string }[] = [
  { value: "residential", label: "Residential" },
  { value: "public", label: "Public" },
  { value: "both", label: "Both" },
];

export const PLATFORM_OPTIONS: { value: string; label: string }[] = [
  { value: "web", label: "Web" },
  { value: "mobile", label: "Mobile" },
  { value: "both", label: "Both" },
];

export const ADMIN_ROLES = new Set(["super_admin", "admin", "office_manager"]);

export const PIPELINE_ROLES = new Set([
  "super_admin",
  "admin",
  "office_manager",
  "pls_reviewer",
  "pls_assistant",
  "drafter",
]);

export const ROUTE_ROLES = new Set([
  "super_admin",
  "admin",
  "office_manager",
  "crew_manager",
]);

export const DASHBOARD_ROLES = new Set([
  "super_admin",
  "admin",
  "office_manager",
  "crew_manager",
]);

// Mirrors the backend ROLE_HIERARCHY in rbac.middleware.ts
const ROLE_HIERARCHY: Record<string, Set<string>> = {
  super_admin: new Set([
    "super_admin",
    "admin",
    "office_manager",
    "crew_manager",
    "pls_reviewer",
    "field_crew",
    "drafter",
    "shipping_admin",
  ]),
  admin: new Set([
    "admin",
    "office_manager",
    "crew_manager",
    "pls_reviewer",
    "field_crew",
    "drafter",
    "shipping_admin",
  ]),
  office_manager: new Set([
    "office_manager",
    "crew_manager",
    "pls_reviewer",
    "pls_assistant",
    "field_crew",
    "drafter",
    "shipping_admin",
  ]),
  crew_manager: new Set(["crew_manager", "field_crew"]),
  pls_reviewer: new Set(["pls_reviewer"]),
  pls_assistant: new Set(["pls_assistant"]),
  field_crew: new Set(["field_crew"]),
  drafter: new Set(["drafter"]),
  shipping_admin: new Set(["shipping_admin"]),
};

export function canEditUser(editorRole: string, targetRole: string): boolean {
  return ROLE_HIERARCHY[editorRole]?.has(targetRole) ?? false;
}
