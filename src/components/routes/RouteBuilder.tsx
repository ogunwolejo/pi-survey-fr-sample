"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { X, GripVertical, MapPin } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { ScrollArea } from "@/src/components/ui/scroll-area";
import { Badge } from "@/src/components/ui/badge";
import type { AvailableJob } from "@/src/hooks/useRouteBuilder";
import { haversineDistance } from "@/src/lib/haversine";

interface RouteBuilderProps {
  jobs: AvailableJob[];
  onRemove: (jobId: string) => void;
  onReorder: (newOrder: string[]) => void;
}

function SortableRouteJob({
  job,
  index,
  legDistance,
  onRemove,
}: {
  job: AvailableJob;
  index: number;
  legDistance: number | null;
  onRemove: (jobId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: job.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-2 py-2 text-sm"
    >
      <button
        type="button"
        className="touch-none cursor-grab active:cursor-grabbing shrink-0"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </button>

      <div className="flex items-center justify-center h-6 w-6 rounded-full bg-primary text-white text-xs font-bold shrink-0">
        {index + 1}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-medium truncate text-xs">{job.jobNumber}</span>
          {index === 0 && (
            <Badge variant="outline" className="text-[10px] px-1 py-0 border-primary/40 text-primary">
              REF
            </Badge>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground truncate">
          {job.order
            ? `${job.order.propertyAddressLine1}, ${job.order.propertyCity}`
            : "No address"}
        </p>
      </div>

      {legDistance != null && index > 0 && (
        <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
          +{(legDistance * 1.60934).toFixed(1)} km
        </span>
      )}

      <Button
        variant="ghost"
        size="icon"
        className="h-5 w-5 shrink-0"
        onClick={() => onRemove(job.id)}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
}

export function RouteBuilder({ jobs, onRemove, onReorder }: RouteBuilderProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = jobs.findIndex((j) => j.id === active.id);
    const newIndex = jobs.findIndex((j) => j.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const newOrder = arrayMove(
      jobs.map((j) => j.id),
      oldIndex,
      newIndex
    );
    onReorder(newOrder);
  }

  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
        <MapPin className="h-8 w-8 mb-2 opacity-50" />
        <p className="text-sm font-medium">No jobs in route</p>
        <p className="text-xs mt-1">
          Click jobs from the pool to add them to your route.
          The first job becomes the reference point.
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={jobs.map((j) => j.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-1 pr-2">
            {jobs.map((job, index) => {
              const prevJob = index > 0 ? jobs[index - 1] : null;
              const legDistance = prevJob
                ? haversineDistance(
                    prevJob.propertyLat,
                    prevJob.propertyLng,
                    job.propertyLat,
                    job.propertyLng
                  )
                : null;

              return (
                <SortableRouteJob
                  key={job.id}
                  job={job}
                  index={index}
                  legDistance={legDistance}
                  onRemove={onRemove}
                />
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </ScrollArea>
  );
}
