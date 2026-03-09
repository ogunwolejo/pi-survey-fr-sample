"use client";

import { useState, useEffect } from "react";

export interface CurrentUser {
  userId: string;
  name: string;
  email: string;
  role: string;
  team: string;
  platformAccess: string;
}

function decodeJwtPayload(token: string): CurrentUser | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = parts[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (!decoded.userId || !decoded.role) return null;
    return decoded as CurrentUser;
  } catch {
    return null;
  }
}

export function useCurrentUser(): CurrentUser | null {
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("pi_auth_token");
    if (token) {
      setUser(decodeJwtPayload(token));
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "pi_auth_token") {
        setUser(e.newValue ? decodeJwtPayload(e.newValue) : null);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return user;
}
