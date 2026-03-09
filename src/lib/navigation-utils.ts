import type { NavItem } from "@/src/types/navigation";

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.exactMatch === true) {
    return pathname === item.href;
  }
  return pathname === item.href || pathname.startsWith(item.href + "/");
}
