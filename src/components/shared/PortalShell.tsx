"use client";

import { Menu } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { NotificationCenter } from "@/src/components/shared/NotificationCenter";
import { PushPermissionBanner } from "@/src/components/shared/PushPermissionBanner";
import { Sidebar } from "@/src/components/shared/Sidebar";
import { SidebarMobileDrawer } from "@/src/components/shared/SidebarMobileDrawer";
import { useSidebarState } from "@/src/hooks/useSidebarState";

interface PortalShellProps {
  children: React.ReactNode;
}

export function PortalShell({ children }: PortalShellProps) {
  const {
    isCollapsed,
    isMobileOpen,
    toggleCollapsed,
    openMobile,
    closeMobile,
  } = useSidebarState();

  return (
    <>
      <Sidebar isCollapsed={isCollapsed} onToggleCollapsed={toggleCollapsed} />
      <SidebarMobileDrawer open={isMobileOpen} onClose={closeMobile} />

      <main
        className={`transition-[padding-left] duration-200 ease-in-out ${
          isCollapsed ? "lg:pl-16" : "lg:pl-64"
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-border bg-card px-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={openMobile}
            aria-label="Open navigation menu"
            className="lg:hidden"
          >
            <Menu className="size-5" />
          </Button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <NotificationCenter />
            <div className="mx-1 h-5 w-px bg-border" />
            <a
              href="/logout"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign out
            </a>
          </div>
        </header>
        <PushPermissionBanner />
        <div className="p-6">{children}</div>
      </main>
    </>
  );
}
