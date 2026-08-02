"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { api, setAuthToken, clearSession, ApiClientError } from "@/src/lib/api-client";

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  team: string;
  platformAccess: string;
}

export interface Session {
  token: string;
  expiresAt: string;
}

export type VerificationMethod = "magic_link" | "otp";
export type AuthStep = "email" | "method" | "waiting" | "otp_entry";

const COOKIE_MAX_AGE = 604800; // 7 days

function setAuthCookie(set: boolean): void {
  if (typeof document === "undefined") return;
  if (set) {
    document.cookie = `pi_auth=1; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  } else {
    document.cookie = "pi_auth=; path=/; max-age=0; SameSite=Lax";
  }
}

function storeSession(token: string): void {
  setAuthToken(token);
  setAuthCookie(true);
}

const PLATFORM_DENIED_MSG =
  "Your account is configured for mobile access only. Please use the Pi Surveying mobile app.";

export function useAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [step, setStep] = useState<AuthStep>("email");
  const [email, setEmail] = useState("");
  const [method, setMethod] = useState<VerificationMethod | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  function startCooldown(seconds: number) {
    setCooldownSeconds(seconds);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) clearInterval(cooldownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  const requestMagicLink = useCallback(
    async (userEmail: string): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        await api.post(
          "/api/auth/magic-link",
          { email: userEmail, platform: "web" },
          { authRequired: false },
        );
        setEmail(userEmail);
        setMethod("magic_link");
        setStep("waiting");
        startCooldown(60);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to send sign-in link");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const checkEmail = useCallback(async (userEmail: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    setErrorCode(null);
    try {
      const response = await api.post<{ email: string; exists: true }>(
        "/api/auth/check-email",
        { email: userEmail, platform: "web" },
        { authRequired: false },
      );
      setEmail(response.data.email);
      setStep("method");
      return true;
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "PLATFORM_ACCESS_DENIED") {
        setError(PLATFORM_DENIED_MSG);
        setErrorCode(err.code);
      } else {
        setError(err instanceof Error ? err.message : "Unable to check this email address");
      }
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const requestOtp = useCallback(
    async (userEmail: string): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        await api.post(
          "/api/auth/otp",
          { email: userEmail, platform: "web" },
          { authRequired: false },
        );
        setEmail(userEmail);
        setMethod("otp");
        setStep("otp_entry");
        startCooldown(60);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to send code");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const verifyOtp = useCallback(
    async (
      userEmail: string,
      code: string,
    ): Promise<{ user: User; session: Session } | null> => {
      setLoading(true);
      setError(null);
      setErrorCode(null);
      try {
        const res = await api.post<{ user: User; session: Session }>(
          "/api/auth/otp/verify",
          { email: userEmail, code, platform: "web" },
          { authRequired: false },
        );
        storeSession(res.data.session.token);
        return res.data;
      } catch (err) {
        if (err instanceof ApiClientError && err.code === "PLATFORM_ACCESS_DENIED") {
          setError(PLATFORM_DENIED_MSG);
          setErrorCode("PLATFORM_ACCESS_DENIED");
        } else {
          setError(err instanceof Error ? err.message : "Invalid code");
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const verifyMagicLink = useCallback(
    async (
      token: string,
    ): Promise<{ user: User; session: Session } | null> => {
      setLoading(true);
      setError(null);
      setErrorCode(null);
      try {
        const res = await api.get<{ user: User; session: Session }>(
          `/api/auth/magic-link/verify/${token}`,
          { authRequired: false },
        );
        storeSession(res.data.session.token);
        return res.data;
      } catch (err) {
        if (err instanceof ApiClientError && err.code === "PLATFORM_ACCESS_DENIED") {
          setError(PLATFORM_DENIED_MSG);
          setErrorCode("PLATFORM_ACCESS_DENIED");
        } else {
          setError(err instanceof Error ? err.message : "Link is invalid or has expired");
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const resend = useCallback(
    async (userEmail: string, resendMethod: VerificationMethod): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        await api.post(
          "/api/auth/resend",
          { email: userEmail, method: resendMethod, platform: "web" },
          { authRequired: false },
        );
        startCooldown(60);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to resend");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await api.post("/api/auth/signout");
    } finally {
      clearSession();
      setAuthCookie(false);
    }
  }, []);

  const reset = useCallback(() => {
    setStep("email");
    setEmail("");
    setMethod(null);
    setError(null);
    setErrorCode(null);
    setCooldownSeconds(0);
  }, []);

  return {
    loading,
    error,
    errorCode,
    step,
    setStep,
    email,
    setEmail,
    method,
    cooldownSeconds,
    checkEmail,
    requestMagicLink,
    requestOtp,
    verifyOtp,
    verifyMagicLink,
    resend,
    signOut,
    reset,
  };
}
