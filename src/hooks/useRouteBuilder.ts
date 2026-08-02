"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { api } from "@/src/lib/api-client";

export interface AvailableJob {
  id: string;
  jobNumber: string;
  status: string;
  propertyLat: number | null;
  propertyLng: number | null;
  fieldDate: string | null;
  internalDueDate: string | null;
  stakingRequired: boolean;
  isAlta: boolean;
  specialNotes: string | null;
  complexityTag: string | null;
  distanceMiles: number | null;
  assignedCrew: { id: string; name: string } | null;
  order: {
    propertyAddressLine1: string;
    propertyAddressLine2: string | null;
    propertyCity: string;
    propertyState: string;
    propertyZip: string;
    surveyType: string;
    orderNumber: string;
  } | null;
}

export interface Crew {
  id: string;
  name: string;
  crewNumber: number;
  isActive: boolean;
}

export interface CalendarCounts {
  [date: string]: number;
}

export interface DistanceInfo {
  distanceKm: number;
  durationMinutes: number;
}

export type RouteBuilderView = "table" | "builder";

export function useRouteBuilder(initialJobId?: string | null, editRouteId?: string | null) {
  const [view, setView] = useState<RouteBuilderView>("table");
  const [crews, setCrews] = useState<Crew[]>([]);
  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());
  const [calendarCounts, setCalendarCounts] = useState<CalendarCounts>({});
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [availableJobs, setAvailableJobs] = useState<AvailableJob[]>([]);
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);

  const [loadingCrews, setLoadingCrews] = useState(false);
  const [loadingCounts, setLoadingCounts] = useState(false);
  const [loadingJobs, setLoadingJobs] = useState(false);

  const [initialApplied, setInitialApplied] = useState(false);
  const [initialJobData, setInitialJobData] = useState<{
    id: string;
    assignedCrewId: string;
    fieldDate: string;
  } | null>(null);

  // Edit mode state
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [editApplied, setEditApplied] = useState(false);

  // Fetch active crews
  const fetchCrews = useCallback(async () => {
    setLoadingCrews(true);
    try {
      const res = await api.get<Crew[]>("/api/crews?active=true");
      setCrews(res.data);
    } catch {
      // ignore
    } finally {
      setLoadingCrews(false);
    }
  }, []);

  useEffect(() => {
    void fetchCrews();
  }, [fetchCrews]);

  // Auto-fetch job data if initialJobId provided (US5)
  useEffect(() => {
    if (!initialJobId || initialApplied) return;
    void (async () => {
      try {
        const res = await api.get<{
          id: string;
          assignedCrewId: string | null;
          fieldDate: string | null;
        }>(`/api/jobs/${initialJobId}`);
        if (res.data.assignedCrewId && res.data.fieldDate) {
          setInitialJobData({
            id: res.data.id,
            assignedCrewId: res.data.assignedCrewId,
            fieldDate: res.data.fieldDate,
          });
          setSelectedCrewId(res.data.assignedCrewId);
          const fd = new Date(res.data.fieldDate);
          setCalendarMonth(fd);
          setSelectedDate(fd);
          setView("builder");
        }
        setInitialApplied(true);
      } catch {
        setInitialApplied(true);
      }
    })();
  }, [initialJobId, initialApplied]);

  // Load existing route for editing
  useEffect(() => {
    if (!editRouteId || editApplied) return;
    void (async () => {
      try {
        const res = await api.get<{
          id: string;
          routeDate: string;
          crewId: string;
          status: string;
          crew: { id: string } | null;
          routeJobs: Array<{ jobId: string; sortOrder: number }>;
        }>(`/api/routes/${editRouteId}`);

        const route = res.data;
        setEditingRouteId(route.id);
        setSelectedCrewId(route.crew?.id ?? route.crewId);
        const rd = new Date(route.routeDate);
        setCalendarMonth(rd);
        setSelectedDate(rd);
        setSelectedJobIds(
          route.routeJobs
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((rj) => rj.jobId)
        );
        setView("builder");
      } catch {
        // Route not found or access denied — stay on table view
      } finally {
        setEditApplied(true);
      }
    })();
  }, [editRouteId, editApplied]);

  // Fetch calendar counts when crew or month changes
  useEffect(() => {
    if (!selectedCrewId) {
      setCalendarCounts({});
      return;
    }
    const month = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}`;
    setLoadingCounts(true);
    void (async () => {
      try {
        const url = api.buildUrl("/api/routes/calendar-counts", {
          crewId: selectedCrewId,
          month,
        });
        const res = await api.get<CalendarCounts>(url);
        setCalendarCounts(res.data);
      } catch {
        setCalendarCounts({});
      } finally {
        setLoadingCounts(false);
      }
    })();
  }, [selectedCrewId, calendarMonth]);

  // Fetch available jobs when crew and date are selected
  useEffect(() => {
    if (!selectedCrewId || !selectedDate) {
      setAvailableJobs([]);
      return;
    }
    setLoadingJobs(true);
    const dateStr = selectedDate.toISOString().slice(0, 10);
    const params: Record<string, string> = {
      crewId: selectedCrewId,
      date: dateStr,
    };
    if (editingRouteId) {
      params["excludeRouteId"] = editingRouteId;
    }
    void (async () => {
      try {
        const url = api.buildUrl("/api/routes/available-jobs", params);
        const res = await api.get<AvailableJob[]>(url);
        setAvailableJobs(res.data);
      } catch {
        setAvailableJobs([]);
      } finally {
        setLoadingJobs(false);
      }
    })();
  }, [selectedCrewId, selectedDate, editingRouteId]);

  // ─── Job Selection (Reference Point + Distance) ─────────────────────────────

  const [distanceMap, setDistanceMap] = useState<Map<string, DistanceInfo | null>>(new Map());
  const [loadingDistances, setLoadingDistances] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastFingerprintRef = useRef("");

  function selectJob(jobId: string) {
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev : [...prev, jobId]
    );
  }

  function removeJob(jobId: string) {
    setSelectedJobIds((prev) => prev.filter((id) => id !== jobId));
  }

  function reorderJobs(newOrder: string[]) {
    setSelectedJobIds(newOrder);
  }

  /**
   * Debounced distance fetch that only fires when the reference point
   * or the set of pool destinations actually changes.
   *
   * Key optimisations:
   *  - Fingerprint comparison: reorder / remove-middle won't refetch
   *    if the last job (reference) and destination set remain the same.
   *  - 300ms debounce: rapid clicks coalesce into a single request.
   *  - AbortController: superseded requests are cancelled in-flight.
   *  - Server-side haversine fallback: no client-side fallback logic needed.
   */
  useEffect(() => {
    if (selectedJobIds.length === 0) {
      lastFingerprintRef.current = "";
      setDistanceMap(new Map());
      setLoadingDistances(false);
      return;
    }

    const lastJobId = selectedJobIds[selectedJobIds.length - 1]!;
    const jobIndex = new Map(availableJobs.map((j) => [j.id, j]));
    const lastJob = jobIndex.get(lastJobId);
    const refLat = lastJob?.propertyLat;
    const refLng = lastJob?.propertyLng;

    if (refLat == null || refLng == null) {
      lastFingerprintRef.current = "";
      setDistanceMap(new Map());
      setLoadingDistances(false);
      return;
    }

    const selectedSet = new Set(selectedJobIds);
    const destinations: Array<{ jobId: string; lat: number; lng: number }> = [];
    for (const j of availableJobs) {
      if (selectedSet.has(j.id) || j.propertyLat == null || j.propertyLng == null) continue;
      destinations.push({ jobId: j.id, lat: j.propertyLat, lng: j.propertyLng });
    }

    if (destinations.length === 0) {
      lastFingerprintRef.current = "";
      setDistanceMap(new Map());
      setLoadingDistances(false);
      return;
    }

    // Stable fingerprint: ref coords + sorted dest IDs
    // Avoids refetching when middle jobs are removed/reordered but the
    // reference point and pool remain unchanged.
    const destIds = destinations.map((d) => d.jobId).sort().join(",");
    const fingerprint = `${refLat.toFixed(5)},${refLng.toFixed(5)}|${destIds}`;

    if (fingerprint === lastFingerprintRef.current) return;
    lastFingerprintRef.current = fingerprint;

    // Debounce: coalesce rapid selection clicks into one request
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();

    setLoadingDistances(true);
    debounceRef.current = setTimeout(() => {
      const controller = new AbortController();
      abortRef.current = controller;

      void (async () => {
        try {
          const res = await api.post<Array<{ jobId: string; distanceKm: number; durationMinutes: number }>>(
            "/api/routes/distance-matrix",
            { originLat: refLat, originLng: refLng, destinations },
            { signal: controller.signal }
          );

          if (controller.signal.aborted) return;

          const map = new Map<string, DistanceInfo | null>();
          for (const entry of res.data) {
            map.set(entry.jobId, { distanceKm: entry.distanceKm, durationMinutes: entry.durationMinutes });
          }
          for (const j of availableJobs) {
            if (!selectedSet.has(j.id) && !map.has(j.id)) {
              map.set(j.id, null);
            }
          }
          setDistanceMap(map);
        } catch {
          if (controller.signal.aborted) return;
          setDistanceMap(new Map());
        } finally {
          if (!controller.signal.aborted) setLoadingDistances(false);
        }
      })();
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, [selectedJobIds, availableJobs]);

  // Sort pool jobs by distance (nearest-first). Uses .slice() to avoid
  // mutating the source array, then a comparator that pushes nulls to the end.
  const sortedAvailableJobs = useMemo(() => {
    if (selectedJobIds.length === 0) return availableJobs;

    const selectedSet = new Set(selectedJobIds);
    return availableJobs
      .filter((j) => !selectedSet.has(j.id))
      .slice()
      .sort((a, b) => {
        const distA = distanceMap.get(a.id);
        const distB = distanceMap.get(b.id);
        if (distA == null && distB == null) return 0;
        if (distA == null) return 1;
        if (distB == null) return -1;
        return distA.distanceKm - distB.distanceKm;
      });
  }, [availableJobs, selectedJobIds, distanceMap]);

  // O(n+m) indexed lookup instead of O(n*m) nested .find()
  const selectedJobs = useMemo(() => {
    const jobIndex = new Map(availableJobs.map((j) => [j.id, j]));
    return selectedJobIds
      .map((id) => jobIndex.get(id))
      .filter((j): j is AvailableJob => j !== undefined);
  }, [selectedJobIds, availableJobs]);

  // ─── Route Creation / Update ────────────────────────────────────────────────

  const isEditing = editingRouteId !== null;

  async function createRoute(): Promise<string> {
    if (!selectedCrewId || !selectedDate || selectedJobIds.length === 0) {
      throw new Error("Missing crew, date, or jobs");
    }
    const dateStr = selectedDate.toISOString().slice(0, 10);
    const res = await api.post<{ id: string }>("/api/routes", {
      routeDate: dateStr,
      crewId: selectedCrewId,
      jobIds: selectedJobIds,
    });
    return res.data.id;
  }

  async function updateRoute(): Promise<string> {
    if (!editingRouteId || selectedJobIds.length === 0) {
      throw new Error("Missing route or jobs");
    }
    await api.put(`/api/routes/${editingRouteId}`, {
      jobIds: selectedJobIds,
    });
    return editingRouteId;
  }

  async function saveRoute(): Promise<string> {
    return isEditing ? updateRoute() : createRoute();
  }

  function resetBuilder() {
    setSelectedJobIds([]);
    setSelectedDate(null);
    setAvailableJobs([]);
    setEditingRouteId(null);
    setEditApplied(false);
  }

  return {
    // View
    view,
    setView,

    // Crews
    crews,
    selectedCrewId,
    setSelectedCrewId,
    loadingCrews,

    // Calendar
    calendarMonth,
    setCalendarMonth,
    calendarCounts,
    loadingCounts,

    // Date + Available Jobs
    selectedDate,
    setSelectedDate,
    availableJobs,
    sortedAvailableJobs,
    loadingJobs,

    // Route Builder
    selectedJobIds,
    selectedJobs,
    distanceMap,
    loadingDistances,
    selectJob,
    removeJob,
    reorderJobs,
    createRoute,
    saveRoute,
    resetBuilder,

    // Edit mode
    isEditing,
    editingRouteId,

    // Auto-select context (US5)
    initialJobData,
  };
}
