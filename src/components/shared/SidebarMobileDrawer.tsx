"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/src/components/ui/sheet";
import { NAV_GROUPS } from "@/src/config/navigation";
import { isNavItemActive } from "@/src/lib/navigation-utils";
import { useCurrentUser } from "@/src/hooks/useCurrentUser";
import { SidebarUserProfile } from "@/src/components/shared/SidebarUserProfile";
import { VisuallyHidden as VisuallyHiddenPrimitive } from "radix-ui";

interface SidebarMobileDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function SidebarMobileDrawer({
  open,
  onClose,
}: SidebarMobileDrawerProps) {
  const pathname = usePathname();
  const currentUser = useCurrentUser();

  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-64 gap-0 border-r-0 bg-sidebar p-0 text-sidebar-foreground"
      >
        <VisuallyHiddenPrimitive.Root>
          <SheetTitle>Navigation</SheetTitle>
        </VisuallyHiddenPrimitive.Root>

        <div className="flex h-16 shrink-0 items-center border-b border-white/10 px-6 gap-2.5">
          <div className="flex size-7 items-center justify-center rounded-lg bg-white/20 shrink-0">
            <span className="select-none text-sm font-bold leading-none text-white">
              π
            </span>
          </div>
          <span className="font-semibold text-white">Pi Surveying</span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV_GROUPS.map((group, groupIndex) => (
            <div key={group.label ?? groupIndex}>
              {group.label && (
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-widest text-white/50">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => {
                const active = isNavItemActive(pathname, item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "border-l-[3px] border-white/90 bg-white/10 font-medium text-white"
                        : "border-l-[3px] border-transparent text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="size-5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <SidebarUserProfile isCollapsed={false} user={currentUser} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
