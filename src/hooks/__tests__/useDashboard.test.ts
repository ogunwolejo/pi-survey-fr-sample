import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";

const mockGet = vi.fn();
const mockBuildUrl = vi.fn((path: string, params?: Record<string, unknown>) => {
  if (!params) return path;
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return qs ? `${path}?${qs}` : path;
});

vi.mock("@/src/lib/api-client", () => ({
  api: {
    get: (path: string) => mockGet(path),
    buildUrl: (path: string, params?: Record<string, unknown>) => mockBuildUrl(path, params),
  },
  ApiClientError: class ApiClientError extends Error {
    code: string;
    constructor(code: string, message: string) {
      super(message);
      this.code = code;
      this.name = "ApiClientError";
    }
  },
}));

import { useDashboard } from "../useDashboard";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useDashboard", () => {
  it("returns loading=true initially", () => {
    mockGet.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useDashboard("/api/quotes"));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toEqual([]);
  });

  it("returns data after successful fetch", async () => {
    const items = [{ id: "1" }, { id: "2" }];
    mockGet.mockResolvedValue({
      data: items,
      meta: { page: 1, limit: 25, total: 2, totalPages: 1 },
    });

    const { result } = renderHook(() => useDashboard("/api/quotes"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual(items);
    expect(result.current.total).toBe(2);
    expect(result.current.error).toBeNull();
  });

  it("sets error on fetch failure", async () => {
    mockGet.mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() => useDashboard("/api/quotes"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe("Failed to load data");
    expect(result.current.data).toEqual([]);
  });

  it("triggers refetch with debounced search", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      mockGet.mockResolvedValue({ data: [], meta: { total: 0 } });

      const { result } = renderHook(() => useDashboard("/api/quotes"));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const initialCallCount = mockGet.mock.calls.length;

      act(() => {
        result.current.setSearch("boundary");
      });

      // Advance past 300ms debounce
      act(() => {
        vi.advanceTimersByTime(350);
      });

      await waitFor(() => {
        expect(mockGet.mock.calls.length).toBeGreaterThan(initialCallCount);
      });

      const lastBuildUrlCall = mockBuildUrl.mock.calls[mockBuildUrl.mock.calls.length - 1];
      expect(lastBuildUrlCall).toBeDefined();
      const params = lastBuildUrlCall![1] as Record<string, unknown>;
      expect(params.search).toBe("boundary");
    } finally {
      vi.useRealTimers();
    }
  });

  it("triggers refetch on page change", async () => {
    mockGet.mockResolvedValue({ data: [], meta: { total: 50 } });

    const { result } = renderHook(() => useDashboard("/api/quotes"));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const callCountAfterInit = mockGet.mock.calls.length;

    act(() => {
      result.current.setPage(2);
    });

    await waitFor(() => {
      expect(mockGet.mock.calls.length).toBeGreaterThan(callCountAfterInit);
    });

    const lastBuildUrlCall = mockBuildUrl.mock.calls[mockBuildUrl.mock.calls.length - 1];
    const params = lastBuildUrlCall![1] as Record<string, unknown>;
    expect(params.page).toBe(2);
  });

  it("resets page to 1 when search changes", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      mockGet.mockResolvedValue({ data: [], meta: { total: 50 } });

      const { result } = renderHook(() => useDashboard("/api/quotes"));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.setPage(3);
      });

      await waitFor(() => {
        expect(result.current.page).toBe(3);
      });

      act(() => {
        result.current.setSearch("test");
      });

      act(() => {
        vi.advanceTimersByTime(350);
      });

      await waitFor(() => {
        expect(result.current.page).toBe(1);
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
