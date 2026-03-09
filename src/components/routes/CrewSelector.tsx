"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Skeleton } from "@/src/components/ui/skeleton";
import type { Crew } from "@/src/hooks/useRouteBuilder";

interface CrewSelectorProps {
  crews: Crew[];
  selectedCrewId: string | null;
  loading: boolean;
  onSelect: (crewId: string) => void;
}

export function CrewSelector({
  crews,
  selectedCrewId,
  loading,
  onSelect,
}: CrewSelectorProps) {
  if (loading) {
    return <Skeleton className="h-9 w-56" />;
  }

  return (
    <Select
      value={selectedCrewId ?? ""}
      onValueChange={onSelect}
    >
      <SelectTrigger className="w-56">
        <SelectValue placeholder="Select a crew" />
      </SelectTrigger>
      <SelectContent>
        {crews.map((crew) => (
          <SelectItem key={crew.id} value={crew.id}>
            Crew {crew.crewNumber} — {crew.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
