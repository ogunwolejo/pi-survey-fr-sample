"use client";

import { useState, useCallback, useEffect } from "react";
import { api } from "@/src/lib/api-client";

export interface PendingJob {
  id: string;
  jobNumber: string;
  status: string;
  propertyLat: number | null;
  propertyLng: number | null;
  internalDueDate: string | null;
  fieldDate: string | null;
  stakingRequired: boolean;
  specialNotes: string | null;
  isAlta: boolean;
  team: string;
  complexityTag: string | null;
  assignedCrew: { id: string; name: string } | null;
  order: {
    propertyAddressLine1: string;
    propertyCity: string;
    propertyState: string;
    propertyZip: string;
    surveyType: string;
    orderNumber: string;
  } | null;
}

export interface DirectionsResult {
  totalDriveTimeMinutes: number;
  totalDistanceMeters: number;
  polyline: string | null;
  legs: Array<{ durationSeconds: number; distanceMeters: number }>;
}

export function useRouteMap(teamFilter?: string, initialJobId?: string | null) {
  const [pendingJobs, setPendingJobs] = useState<PendingJob[]>([]);
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [directions, setDirections] = useState<DirectionsResult | null>(null);
  const [currentRouteId, setCurrentRouteId] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [initialApplied, setInitialApplied] = useState(false);

  const fetchPendingJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = teamFilter ? `?team=${teamFilter}` : "";
      const res = await api.get<PendingJob[]>(`/api/routes/pending-jobs${params}`);
      setPendingJobs(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [teamFilter]);

  useEffect(() => { void fetchPendingJobs(); }, [fetchPendingJobs]);

  useEffect(() => {
    if (initialApplied || !initialJobId || loading || pendingJobs.length === 0) return;
    if (pendingJobs.some((j) => j.id === initialJobId)) {
      setSelectedJobIds((prev) =>
        prev.includes(initialJobId) ? prev : [initialJobId, ...prev]
      );
    }
    setInitialApplied(true);
  }, [initialJobId, loading, pendingJobs, initialApplied]);

  function toggleJob(jobId: string) {
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
    setDirections(null); // clear directions when selection changes
  }

  function reorderJobs(newOrder: string[]) {
    setSelectedJobIds(newOrder);
    setDirections(null);
  }

  async function createRoute(
    crewId: string,
    routeDate: string,
    siteContacts?: Record<string, { name: string; email: string; phone: string }>
  ): Promise<string> {
    const res = await api.post<{ id: string }>("/api/routes", {
      routeDate,
      crewId,
      jobIds: selectedJobIds,
      siteContacts,
    });
    setCurrentRouteId(res.data.id);
    return res.data.id;
  }

  async function calculateDirections(routeId?: string): Promise<DirectionsResult | null> {
    const id = routeId ?? currentRouteId;
    if (!id) return null;
    setCalculating(true);
    try {
      const res = await api.post<DirectionsResult>(`/api/routes/${id}/calculate-directions`);
      setDirections(res.data);
      return res.data;
    } catch {
      return null;
    } finally {
      setCalculating(false);
    }
  }

  const selectedJobs = selectedJobIds
    .map((id) => pendingJobs.find((j) => j.id === id))
    .filter((j): j is PendingJob => !!j);

  return {
    pendingJobs,
    selectedJobs,
    selectedJobIds,
    loading,
    directions,
    calculating,
    currentRouteId,
    toggleJob,
    reorderJobs,
    createRoute,
    calculateDirections,
    refetch: fetchPendingJobs,
  };
}
