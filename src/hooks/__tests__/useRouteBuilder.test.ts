import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockBuildUrl = vi.fn((path: string) => path);

vi.mock("@/src/lib/api-client", () => ({
  api: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    buildUrl: (...args: unknown[]) => mockBuildUrl(...args),
  },
}));

import { useRouteBuilder } from "../useRouteBuilder";

beforeEach(() => {
  vi.clearAllMocks();
  mockGet.mockResolvedValue({ data: [] });
});

describe("useRouteBuilder", () => {
  describe("initial state", () => {
    it("starts with table view", () => {
      const { result } = renderHook(() => useRouteBuilder());
      expect(result.current.view).toBe("table");
    });

    it("starts with no selected crew", () => {
      const { result } = renderHook(() => useRouteBuilder());
      expect(result.current.selectedCrewId).toBeNull();
    });

    it("starts with empty selected jobs", () => {
      const { result } = renderHook(() => useRouteBuilder());
      expect(result.current.selectedJobIds).toEqual([]);
    });
  });

  describe("selectJob (reference point)", () => {
    it("first click adds the job as reference point", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-1"));
      expect(result.current.selectedJobIds).toEqual(["job-1"]);
    });

    it("subsequent clicks append to the route", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-1"));
      act(() => result.current.selectJob("job-2"));
      act(() => result.current.selectJob("job-3"));
      expect(result.current.selectedJobIds).toEqual(["job-1", "job-2", "job-3"]);
    });

    it("does not duplicate already selected jobs", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-1"));
      act(() => result.current.selectJob("job-1"));
      expect(result.current.selectedJobIds).toEqual(["job-1"]);
    });
  });

  describe("removeJob", () => {
    it("removes a job from the selection", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-1"));
      act(() => result.current.selectJob("job-2"));
      act(() => result.current.removeJob("job-1"));
      expect(result.current.selectedJobIds).toEqual(["job-2"]);
    });
  });

  describe("reorderJobs", () => {
    it("updates the order of selected job IDs", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-1"));
      act(() => result.current.selectJob("job-2"));
      act(() => result.current.selectJob("job-3"));
      act(() => result.current.reorderJobs(["job-3", "job-1", "job-2"]));
      expect(result.current.selectedJobIds).toEqual(["job-3", "job-1", "job-2"]);
    });
  });

  describe("resetBuilder", () => {
    it("clears selection, date, and available jobs", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-1"));
      act(() => result.current.resetBuilder());
      expect(result.current.selectedJobIds).toEqual([]);
      expect(result.current.selectedDate).toBeNull();
    });
  });

  describe("reorderJobs (drag-and-drop)", () => {
    it("reordering moves last reference and recalculates", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("job-a"));
      act(() => result.current.selectJob("job-b"));
      act(() => result.current.selectJob("job-c"));
      act(() => result.current.reorderJobs(["job-c", "job-a", "job-b"]));
      expect(result.current.selectedJobIds).toEqual(["job-c", "job-a", "job-b"]);
    });

    it("reorder to single element preserves it", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.selectJob("only-job"));
      act(() => result.current.reorderJobs(["only-job"]));
      expect(result.current.selectedJobIds).toEqual(["only-job"]);
    });

    it("reorder empty array results in empty", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.reorderJobs([]));
      expect(result.current.selectedJobIds).toEqual([]);
    });
  });

  describe("view switching", () => {
    it("can switch to builder view", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.setView("builder"));
      expect(result.current.view).toBe("builder");
    });

    it("can switch back to table view", () => {
      const { result } = renderHook(() => useRouteBuilder());
      act(() => result.current.setView("builder"));
      act(() => result.current.setView("table"));
      expect(result.current.view).toBe("table");
    });
  });
});
