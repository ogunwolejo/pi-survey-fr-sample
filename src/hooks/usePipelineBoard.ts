"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/src/lib/api-client";
import { useSocket } from "@/src/hooks/useSocket";
import type { PipelineJobCard } from "@/src/components/pipeline/PipelineCard";

export interface PipelineColumn {
  status: string;
  jobs: PipelineJobCard[];
}

interface PipelineJobMovedEvent {
  jobId: string;
  fromStatus: string;
  toStatus: string;
  jobCard: PipelineJobCard;
}

export function usePipelineBoard(filters: { team?: string; isAlta?: boolean | null }) {
  const [columns, setColumns] = useState<PipelineColumn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { joinRoom, on } = useSocket();

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.team) params.set("team", filters.team);
      if (filters.isAlta === true) params.set("isAlta", "true");
      if (filters.isAlta === false) params.set("isAlta", "false");

      const res = await api.get<PipelineColumn[]>(`/api/pipeline/board?${params.toString()}`);
      setColumns(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pipeline");
    } finally {
      setLoading(false);
    }
  }, [filters.team, filters.isAlta]);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  useEffect(() => {
    joinRoom("pipeline:board");
    const off = on("pipeline:job-moved", (event: PipelineJobMovedEvent) => {
      setColumns((prev) =>
        prev.map((col) => {
          if (col.status === event.fromStatus) {
            return { ...col, jobs: col.jobs.filter((j) => j.id !== event.jobId) };
          }
          if (col.status === event.toStatus) {
            const already = col.jobs.some((j) => j.id === event.jobId);
            if (already) {
              return {
                ...col,
                jobs: col.jobs.map((j) => (j.id === event.jobId ? event.jobCard : j)),
              };
            }
            return { ...col, jobs: [...col.jobs, event.jobCard] };
          }
          return col;
        })
      );
    });
    return () => off();
  }, [joinRoom, on]);

  return { columns, loading, error, refetch: fetchBoard };
}
