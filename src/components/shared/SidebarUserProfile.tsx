"use client";

import { useState, useEffect } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";
import { Skeleton } from "@/src/components/ui/skeleton";
import { getInitials } from "@/src/lib/sidebar-utils";
import type { CurrentUser } from "@/src/hooks/useCurrentUser";

interface SidebarUserProfileProps {
  isCollapsed: boolean;
  user: CurrentUser | null;
}

function ExpandedProfile({ user }: { user: CurrentUser }) {
  const displayName = user.name || user.email;
  const showEmail = Boolean(user.name);

  return (
    <div className="min-w-0 px-1">
      <p className="truncate text-sm font-medium text-white">{displayName}</p>
      {showEmail && (
        <p className="truncate text-xs text-white/60">{user.email}</p>
      )}
    </div>
  );
}

function CollapsedProfile({ user }: { user: CurrentUser }) {
  const initials = getInitials(user.name, user.email);
  const label = user.name
    ? `Logged in as ${user.name}, ${user.email}`
    : `Logged in as ${user.email}`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          tabIndex={0}
          role="status"
          aria-label={label}
          className="flex size-8 items-center justify-center rounded-full bg-white/20 text-xs font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {initials}
        </div>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        <p className="font-medium">{user.name || user.email}</p>
        {user.name && (
          <p className="text-xs text-muted-foreground">{user.email}</p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

function LoadingSkeleton({ isCollapsed }: { isCollapsed: boolean }) {
  if (isCollapsed) {
    return <Skeleton className="size-8 rounded-full bg-white/10" />;
  }

  return (
    <div className="space-y-1.5 px-1">
      <Skeleton className="h-4 w-28 bg-white/10" />
      <Skeleton className="h-3 w-36 bg-white/10" />
    </div>
  );
}

export function SidebarUserProfile({ isCollapsed, user }: SidebarUserProfileProps) {
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setHasToken(Boolean(localStorage.getItem("pi_auth_token")));
  }, []);

  if (!user && !hasToken) {
    return null;
  }

  if (!user) {
    return (
      <div className={`mb-2 ${isCollapsed ? "flex justify-center" : ""}`}>
        <LoadingSkeleton isCollapsed={isCollapsed} />
      </div>
    );
  }

  return (
    <div className={`mb-2 ${isCollapsed ? "flex justify-center" : ""}`}>
      {isCollapsed ? (
        <CollapsedProfile user={user} />
      ) : (
        <ExpandedProfile user={user} />
      )}
    </div>
  );
}
