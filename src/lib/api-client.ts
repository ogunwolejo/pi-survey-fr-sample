/**
 * Pi Surveying Portal — Typed API client
 * All fetch calls to the Express backend go through here.
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface ApiResponse<T = unknown> {
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

class ApiClientError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

let _token: string | null = null;

export function setAuthToken(token: string | null): void {
  _token = token;
  if (typeof window !== "undefined") {
    if (token) {
      localStorage.setItem("pi_auth_token", token);
    } else {
      localStorage.removeItem("pi_auth_token");
    }
    import("@/src/hooks/useSocket").then((m) => m.refreshSocketAuth()).catch(() => {});
  }
}

export function clearSession(): void {
  setAuthToken(null);
  if (typeof document !== "undefined") {
    document.cookie = "pi_auth=; path=/; max-age=0; SameSite=Lax";
  }
}

function getToken(): string | null {
  if (_token) return _token;
  if (typeof window !== "undefined") {
    return localStorage.getItem("pi_auth_token");
  }
  return null;
}

// ─── Cross-tab session sync ──────────────────────────────────────────────────

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== "pi_auth_token") return;

    if (e.newValue && !e.oldValue) {
      _token = e.newValue;
    } else if (!e.newValue && e.oldValue) {
      _token = null;
      const callbackUrl = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/signin?callbackUrl=${callbackUrl}`;
    }
  });
}

// ─── Request ─────────────────────────────────────────────────────────────────

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: { authRequired?: boolean; customHeaders?: Record<string, string>; signal?: AbortSignal } = {},
): Promise<ApiResponse<T>> {
  const { authRequired = true, customHeaders = {}, signal } = options;
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...customHeaders,
  };

  if (authRequired && token) {
    headers["Authorization"] = `Bearer ${token}`;
  } else if (authRequired && !token) {
    if (typeof window !== "undefined") {
      const callbackUrl = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/signin?callbackUrl=${callbackUrl}`;
    }
    throw new ApiClientError("UNAUTHORIZED", "Not authenticated", 401);
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (res.status === 204) {
    return { data: null as T };
  }

  // 401 interception — session expired or token revoked
  if (res.status === 401 && authRequired) {
    clearSession();
    if (typeof window !== "undefined") {
      const callbackUrl = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/signin?callbackUrl=${callbackUrl}&expired=1`;
    }
    throw new ApiClientError("UNAUTHORIZED", "Session expired", 401);
  }

  const json = (await res.json()) as ApiResponse<T> | ApiError;

  if (!res.ok) {
    const err = json as ApiError;
    throw new ApiClientError(
      err.error?.code ?? "API_ERROR",
      err.error?.message ?? `HTTP ${res.status}`,
      res.status,
      err.error?.details,
    );
  }

  return json as ApiResponse<T>;
}

export const api = {
  get: <T>(path: string, options?: { authRequired?: boolean }) =>
    request<T>("GET", path, undefined, options),

  post: <T>(path: string, body?: unknown, options?: { authRequired?: boolean; signal?: AbortSignal }) =>
    request<T>("POST", path, body, options),

  put: <T>(path: string, body?: unknown, options?: { authRequired?: boolean }) =>
    request<T>("PUT", path, body, options),

  patch: <T>(path: string, body?: unknown, options?: { authRequired?: boolean }) =>
    request<T>("PATCH", path, body, options),

  delete: <T = void>(path: string, options?: { authRequired?: boolean; data?: unknown }) =>
    request<T>("DELETE", path, options?.data, { authRequired: options?.authRequired }),

  buildUrl: (
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): string => {
    if (!params) return path;
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join("&");
    return qs ? `${path}?${qs}` : path;
  },
};

export { ApiClientError };
