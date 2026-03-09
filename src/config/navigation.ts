import {
  FileText,
  ShoppingCart,
  Briefcase,
  Users,
  CreditCard,
  Truck,
  Settings,
  MapPin,
  Kanban,
} from "lucide-react";
import type { NavGroup } from "@/src/types/navigation";

export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { href: "/quotes", label: "Quotes", icon: FileText },
      { href: "/orders", label: "Orders", icon: ShoppingCart },
      { href: "/jobs", label: "Jobs", icon: Briefcase },
      { href: "/contacts", label: "Contacts", icon: Users },
      { href: "/payments", label: "Payments", icon: CreditCard },
      { href: "/shipping", label: "Shipping", icon: Truck },
    ],
  },
  {
    label: "Field Operations",
    allowedRoles: ["super_admin", "admin", "office_manager", "crew_manager", "pls_reviewer", "pls_assistant", "drafter"],
    items: [
      {
        href: "/pipeline",
        label: "Pipeline",
        icon: Kanban,
        allowedRoles: ["super_admin", "admin", "office_manager", "pls_reviewer", "pls_assistant", "drafter"],
      },
      {
        href: "/routes",
        label: "Routes",
        icon: MapPin,
        allowedRoles: ["super_admin", "admin", "office_manager", "crew_manager"],
      },
    ],
  },
  {
    label: "Admin",
    items: [
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];
