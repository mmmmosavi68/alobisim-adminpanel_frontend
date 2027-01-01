import type { ApiResult } from "@/types/api";
import type { AuthResponseDto } from "@/types/auth";
import { clearAuthTokens, getAccessToken, getRefreshToken, isAccessTokenExpiringSoon, setAuthTokens } from "@/lib/auth/token-store";
import { ApiError, ApiStatus } from "./errors";

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "http://localhost:5159";
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");

const DEFAULT_TIMEOUT_MS = 20_000;

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Record<string, QueryValue>;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Skip attaching Bearer token & refresh retry (used for anonymous auth endpoints). */
  anonymous?: boolean;
  /** Internal flag to avoid infinite refresh recursion. */
  _retried?: boolean;
}

let refreshInFlight: Promise<boolean> | null = null;
let unauthorizedListener: (() => void) | null = null;
let forbiddenListener: (() => void) | null = null;

export function setOnUnauthorized(listener: (() => void) | null): void {
  unauthorizedListener = listener;
}

export function setOnForbidden(listener: (() => void) | null): void {
  forbiddenListener = listener;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;

  if (!query) return base;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractApiResult<T>(response: Response, payload: unknown): T {
  if (payload && typeof payload === "object" && "isSuccess" in payload) {
    const envelope = payload as ApiResult<T>;
    if (!envelope.isSuccess || !response.ok) {
      throw new ApiError(response.status, envelope.message || defaultMessageForStatus(response.status), envelope.statusCode, envelope.errorCode ?? null);
    }
    return envelope.data as T;
  }

  if (!response.ok) {
    throw new ApiError(response.status, defaultMessageForStatus(response.status));
  }

  return payload as T;
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return "اطلاعات ارسالی معتبر نیست.";
    case 401:
      return "احراز هویت انجام نشده یا نشست منقضی شده است.";
    case 403:
      return "شما مجوز دسترسی به این بخش را ندارید.";
    case 404:
      return "مورد درخواستی یافت نشد.";
    case 409:
      return "درخواست با وضعیت فعلی اطلاعات در تعارض است.";
    case 422:
      return "داده‌های ارسالی قابل پردازش نیستند.";
    case 429:
      return "تعداد درخواست‌ها بیش از حد مجاز است؛ کمی بعد تلاش کنید.";
    default:
      return status >= 500 ? "خطایی در سرور رخ داده است." : "درخواست ناموفق بود.";
  }
}

export async function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(buildUrl("/api/v1/admin/auth/refresh"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refreshToken }),
      });

      const payload = await parseJsonSafe(response);
      if (!response.ok || !payload || typeof payload !== "object") {
        clearAuthTokens();
        return false;
      }

      const envelope = payload as ApiResult<AuthResponseDto>;
      if (!envelope.isSuccess || !envelope.data?.accessToken) {
        clearAuthTokens();
        return false;
      }

      setAuthTokens({
        accessToken: envelope.data.accessToken,
        refreshToken: envelope.data.refreshToken,
        expiresIn: envelope.data.expiresIn,
        sessionId: envelope.data.sessionId,
      });
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body, headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS, signal, anonymous = false, _retried = false } = options;

  if (!anonymous && (!getAccessToken() || isAccessTokenExpiringSoon()) && getRefreshToken()) {
    await refreshAccessToken();
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(new DOMException("Timeout", "AbortError")), timeoutMs);

  const onExternalAbort = () => controller.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DOMException("Aborted", "AbortError");
    }
    signal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      serializedBody = body;
    } else {
      requestHeaders["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(body);
    }
  }

  if (!anonymous) {
    const token = getAccessToken();
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: serializedBody,
      signal: controller.signal,
    });

    if (response.status === ApiStatus.Unauthorized && !anonymous && !_retried) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return apiRequest<T>(path, { ...options, _retried: true });
      }
      clearAuthTokens();
      unauthorizedListener?.();
    }

    if (response.status === ApiStatus.Forbidden) forbiddenListener?.();

    const payload = await parseJsonSafe(response);
    return extractApiResult<T>(response, payload);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      if (signal?.aborted) throw error;
      throw new ApiError(ApiStatus.Timeout, "پاسخگویی سرور بیش از حد طول کشید. لطفاً دوباره تلاش کنید.");
    }
    throw new ApiError(ApiStatus.NetworkError, "ارتباط با سرور برقرار نشد. دسترسی به سرور API را بررسی کنید.");
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener("abort", onExternalAbort);
  }
}

export async function apiRequestWithHeaders<T>(path: string, options: RequestOptions = {}): Promise<{ data: T; headers: Headers }> {
  const { method = "GET", query, body, headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS, signal, anonymous = false, _retried = false } = options;

  if (!anonymous && (!getAccessToken() || isAccessTokenExpiringSoon()) && getRefreshToken()) {
    await refreshAccessToken();
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(new DOMException("Timeout", "AbortError")), timeoutMs);

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(body);
  }

  if (!anonymous) {
    const token = getAccessToken();
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: serializedBody,
      signal: controller.signal,
    });

    if (response.status === ApiStatus.Unauthorized && !anonymous && !_retried) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return apiRequestWithHeaders<T>(path, { ...options, _retried: true });
      }
      clearAuthTokens();
      unauthorizedListener?.();
    }

    if (response.status === ApiStatus.Forbidden) forbiddenListener?.();

    const payload = await parseJsonSafe(response);
    const data = extractApiResult<T>(response, payload);
    return { data, headers: response.headers };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      if (signal?.aborted) throw error;
      throw new ApiError(ApiStatus.Timeout, "پاسخگویی سرور بیش از حد طول کشید.");
    }
    throw new ApiError(ApiStatus.NetworkError, "ارتباط با سرور برقرار نشد.");
  } finally {
    window.clearTimeout(timeoutId);
  }
}
