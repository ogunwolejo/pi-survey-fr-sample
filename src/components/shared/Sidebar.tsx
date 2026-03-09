"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { NAV_GROUPS } from "@/src/config/navigation";
import { isNavItemActive } from "@/src/lib/navigation-utils";
import { useCurrentUser } from "@/src/hooks/useCurrentUser";
import { SidebarUserProfile } from "@/src/components/shared/SidebarUserProfile";
import type { NavItem, NavGroup } from "@/src/types/navigation";

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
}

function NavLink({
  item,
  pathname,
  isCollapsed,
}: {
  item: NavItem;
  pathname: string;
  isCollapsed: boolean;
}) {
  const active = isNavItemActive(pathname, item);
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
        isCollapsed ? "justify-center" : ""
      } ${
        active
          ? "border-l-[3px] border-white/90 bg-white/10 font-medium text-white"
          : "border-l-[3px] border-transparent text-white/70 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon className="size-5 shrink-0" />
      {!isCollapsed && <span>{item.label}</span>}
    </Link>
  );

  if (isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return link;
}

function filterGroupsByRole(groups: NavGroup[], role: string | undefined): NavGroup[] {
  if (!role) return groups;
  return groups
    .filter((g) => !g.allowedRoles || g.allowedRoles.includes(role))
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.allowedRoles || item.allowedRoles.includes(role)),
    }))
    .filter((g) => g.items.length > 0);
}

export function Sidebar({ isCollapsed, onToggleCollapsed }: SidebarProps) {
  const pathname = usePathname();
  const currentUser = useCurrentUser();
  const visibleGroups = filterGroupsByRole(NAV_GROUPS, currentUser?.role);

  return (
    <aside
      aria-label="Main navigation"
      aria-expanded={!isCollapsed}
      className={`fixed left-0 top-0 z-40 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-in-out lg:flex ${
        isCollapsed ? "w-16" : "w-64"
      }`}
    >
      <div
        className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
          isCollapsed ? "justify-center px-2" : "px-6 gap-2.5"
        }`}
      >
        <div className="flex size-7 items-center justify-center rounded-lg bg-white/20 shrink-0">
          <span className="select-none text-sm font-bold leading-none text-white">
            π
          </span>
        </div>
        {!isCollapsed && (
          <span className="font-semibold text-white">Pi Surveying</span>
        )}
      </div>

      <TooltipProvider delayDuration={0}>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {visibleGroups.map((group, groupIndex) => (
            <div key={group.label ?? groupIndex}>
              {group.label && !isCollapsed && (
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-white/50">
                  {group.label}
                </p>
              )}
              {isCollapsed && group.label && (
                <div className="my-2 border-t border-white/10" />
              )}
              {group.items.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  isCollapsed={isCollapsed}
                />
              ))}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <SidebarUserProfile isCollapsed={isCollapsed} user={currentUser} />
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Toggle sidebar"
            className="flex w-full items-center justify-center rounded-lg p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="size-5" />
            ) : (
              <PanelLeftClose className="size-5" />
            )}
          </button>
        </div>
      </TooltipProvider>
    </aside>
  );
}
