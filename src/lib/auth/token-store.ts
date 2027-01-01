const REFRESH_STORAGE_KEY = "alobisim_rt";
const SESSION_ID_STORAGE_KEY = "alobisim_sid";

/**
 * Access tokens are kept strictly in memory (never in localStorage or URLs).
 * Refresh tokens are stored in sessionStorage so an active tab survives page reload
 * while clearing automatically when the browser session ends, and rotated via /api/v1/admin/auth/refresh.
 */
let inMemoryAccessToken: string | null = null;
let inMemoryExpiresAt = 0;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function isAccessTokenExpiringSoon(bufferSeconds = 20): boolean {
  if (!inMemoryAccessToken || !inMemoryExpiresAt) return true;
  return Date.now() >= inMemoryExpiresAt - bufferSeconds * 1000;
}

export function getRefreshToken(): string | null {
  try {
    return sessionStorage.getItem(REFRESH_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getSessionId(): string | null {
  try {
    return sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthTokens(params: {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  sessionId: string;
}): void {
  inMemoryAccessToken = params.accessToken;
  inMemoryExpiresAt = Date.now() + Math.max(0, params.expiresIn) * 1000;
  try {
    sessionStorage.setItem(REFRESH_STORAGE_KEY, params.refreshToken);
    sessionStorage.setItem(SESSION_ID_STORAGE_KEY, params.sessionId);
  } catch {
    // sessionStorage unavailable (e.g. strict privacy mode) — keep accessToken in memory
  }
}

export function clearAuthTokens(): void {
  inMemoryAccessToken = null;
  inMemoryExpiresAt = 0;
  try {
    sessionStorage.removeItem(REFRESH_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_ID_STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
}

export function hasStoredSession(): boolean {
  return Boolean(inMemoryAccessToken || getRefreshToken());
}
