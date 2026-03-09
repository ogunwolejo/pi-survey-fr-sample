import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** When true, only exact href match triggers active state. Default: false (prefix match). */
  exactMatch?: boolean;
  /** Roles that can see this item. Undefined means all authenticated users. */
  allowedRoles?: string[];
}

export interface NavGroup {
  /** Optional section header (e.g., "Admin"). Omit for ungrouped items. */
  label?: string;
  items: NavItem[];
  /** Roles that can see this group. Undefined means all authenticated users. */
  allowedRoles?: string[];
}
