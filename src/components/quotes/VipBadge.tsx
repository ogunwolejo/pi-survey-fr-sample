"use client";

import { Badge } from "@/src/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip";

interface VipBadgeProps {
  isVip: boolean;
}

export function VipBadge({ isVip }: VipBadgeProps) {
  if (!isVip) return null;
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 font-semibold cursor-default select-none">
            ⭐ VIP
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p>VIP client — minor complexity upcharges and rush fees may be waived per business policy</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
