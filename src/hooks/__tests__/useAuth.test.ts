import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";

const mockPost = vi.fn();
const mockGet = vi.fn();
const mockSetAuthToken = vi.fn();
const mockClearSession = vi.fn();

vi.mock("@/src/lib/api-client", () => ({
  api: {
    post: (...args: unknown[]) => mockPost(...args),
    get: (...args: unknown[]) => mockGet(...args),
  },
  setAuthToken: (...args: unknown[]) => mockSetAuthToken(...args),
  clearSession: (...args: unknown[]) => mockClearSession(...args),
  ApiClientError: class ApiClientError extends Error {
    constructor(
      public readonly code: string,
      message: string,
      public readonly status: number,
    ) {
      super(message);
    }
  },
}));

import { useAuth } from "../useAuth";

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(document, "cookie", {
    writable: true,
    value: "",
  });
});

describe("useAuth", () => {
  describe("initial state", () => {
    it("starts on the email step", () => {
      const { result } = renderHook(() => useAuth());
      expect(result.current.step).toBe("email");
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.email).toBe("");
      expect(result.current.method).toBeNull();
    });
  });

  describe("checkEmail", () => {
    it("confirms the account before showing sign-in methods", async () => {
      mockPost.mockResolvedValue({ data: { email: "test@example.com", exists: true } });
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.checkEmail("test@example.com");
      });

      expect(result.current.step).toBe("method");
      expect(result.current.email).toBe("test@example.com");
      expect(mockPost).toHaveBeenCalledWith(
        "/api/auth/check-email",
        { email: "test@example.com", platform: "web" },
        { authRequired: false },
      );
    });

    it("keeps the user on email entry when the account does not exist", async () => {
      mockPost.mockRejectedValue(new Error("No account exists for this email address."));
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.checkEmail("unknown@example.com");
      });

      expect(result.current.step).toBe("email");
      expect(result.current.error).toBe("No account exists for this email address.");
    });
  });

  describe("requestMagicLink", () => {
    it("calls POST /api/auth/magic-link and moves to waiting step", async () => {
      mockPost.mockResolvedValue({ data: { message: "Sent" } });

      const { result } = renderHook(() => useAuth());

      let success: boolean | undefined;
      await act(async () => {
        success = await result.current.requestMagicLink("test@example.com");
      });

      expect(success).toBe(true);
      expect(result.current.step).toBe("waiting");
      expect(result.current.method).toBe("magic_link");
      expect(mockPost).toHaveBeenCalledWith(
        "/api/auth/magic-link",
        { email: "test@example.com", platform: "web" },
        { authRequired: false },
      );
    });

    it("sets error on failure", async () => {
      mockPost.mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.requestMagicLink("test@example.com");
      });

      expect(result.current.error).toBe("Network error");
      expect(result.current.step).toBe("email");
    });

    it("starts 60-second cooldown on success", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      mockPost.mockResolvedValue({ data: { message: "Sent" } });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.requestMagicLink("test@example.com");
      });

      expect(result.current.cooldownSeconds).toBe(60);

      act(() => {
        vi.advanceTimersByTime(5000);
      });

      expect(result.current.cooldownSeconds).toBe(55);

      vi.useRealTimers();
    });
  });

  describe("requestOtp", () => {
    it("calls POST /api/auth/otp and moves to otp_entry step", async () => {
      mockPost.mockResolvedValue({ data: { message: "Sent" } });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.requestOtp("test@example.com");
      });

      expect(result.current.step).toBe("otp_entry");
      expect(result.current.method).toBe("otp");
      expect(mockPost).toHaveBeenCalledWith(
        "/api/auth/otp",
        { email: "test@example.com", platform: "web" },
        { authRequired: false },
      );
    });
  });

  describe("verifyOtp", () => {
    it("stores session token on success", async () => {
      const sessionData = {
        user: { id: "u-1", email: "test@example.com" },
        session: { token: "jwt-abc", expiresAt: "2026-03-01" },
      };
      mockPost.mockResolvedValue({ data: sessionData });

      const { result } = renderHook(() => useAuth());

      let data: unknown;
      await act(async () => {
        data = await result.current.verifyOtp("test@example.com", "482913");
      });

      expect(data).toEqual(sessionData);
      expect(mockSetAuthToken).toHaveBeenCalledWith("jwt-abc");
    });

    it("sets error on invalid code", async () => {
      mockPost.mockRejectedValue(new Error("Incorrect code"));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        const data = await result.current.verifyOtp("test@example.com", "000000");
        expect(data).toBeNull();
      });

      expect(result.current.error).toBe("Incorrect code");
    });
  });

  describe("verifyMagicLink", () => {
    it("stores session token on success", async () => {
      const sessionData = {
        user: { id: "u-1" },
        session: { token: "jwt-ml", expiresAt: "2026-03-01" },
      };
      mockGet.mockResolvedValue({ data: sessionData });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        const data = await result.current.verifyMagicLink("valid-token");
        expect(data).toEqual(sessionData);
      });

      expect(mockSetAuthToken).toHaveBeenCalledWith("jwt-ml");
    });

    it("sets error on invalid/expired link", async () => {
      mockGet.mockRejectedValue(new Error("Link is invalid or has expired"));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        const data = await result.current.verifyMagicLink("bad-token");
        expect(data).toBeNull();
      });

      expect(result.current.error).toBe("Link is invalid or has expired");
    });
  });

  describe("resend", () => {
    it("calls POST /api/auth/resend and resets cooldown", async () => {
      mockPost.mockResolvedValue({ data: { message: "Sent" } });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.resend("test@example.com", "otp");
      });

      expect(mockPost).toHaveBeenCalledWith(
        "/api/auth/resend",
        { email: "test@example.com", method: "otp", platform: "web" },
        { authRequired: false },
      );
      expect(result.current.cooldownSeconds).toBe(60);
    });
  });

  describe("signOut", () => {
    it("calls signout API and clears session", async () => {
      mockPost.mockResolvedValue({ data: null });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signOut();
      });

      expect(mockPost).toHaveBeenCalledWith("/api/auth/signout");
      expect(mockClearSession).toHaveBeenCalled();
    });

    it("clears session even if API call fails", async () => {
      mockPost.mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        try {
          await result.current.signOut();
        } catch {
          // expected — signOut uses try/finally
        }
      });

      expect(mockClearSession).toHaveBeenCalled();
    });
  });

  describe("reset", () => {
    it("resets all state back to initial", async () => {
      mockPost.mockResolvedValue({ data: { message: "Sent" } });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.requestOtp("test@example.com");
      });

      expect(result.current.step).toBe("otp_entry");

      act(() => {
        result.current.reset();
      });

      expect(result.current.step).toBe("email");
      expect(result.current.email).toBe("");
      expect(result.current.method).toBeNull();
      expect(result.current.error).toBeNull();
    });
  });
});
