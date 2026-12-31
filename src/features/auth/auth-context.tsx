import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { refreshAccessToken, setOnUnauthorized } from "@/lib/api/client";
import {
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from "@/lib/auth/token-store";
import * as authService from "@/services/auth.service";
import type { AuthResponseDto, MeDto } from "@/types/auth";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: MeDto | null;
  completeLogin: (auth: AuthResponseDto) => Promise<void>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  signOutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<MeDto | null>(null);

  const forceUnauthenticated = useCallback(() => {
    clearAuthTokens();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  useEffect(() => {
    setOnUnauthorized(forceUnauthenticated);
    return () => setOnUnauthorized(null);
  }, [forceUnauthenticated]);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      const hasAccess = Boolean(getAccessToken());
      const hasRefresh = Boolean(getRefreshToken());

      if (!hasAccess && !hasRefresh) {
        if (!cancelled) setStatus("unauthenticated");
        return;
      }

      if (!hasAccess && hasRefresh) {
        const refreshed = await refreshAccessToken();
        if (!refreshed) {
          if (!cancelled) forceUnauthenticated();
          return;
        }
      }

      try {
        const me = await authService.getMe();
        if (!cancelled) {
          setUser(me);
          setStatus("authenticated");
        }
      } catch {
        if (!cancelled) forceUnauthenticated();
      }
    }

    void hydrate();

    return () => {
      cancelled = true;
    };
  }, [forceUnauthenticated]);

  const refreshUser = useCallback(async () => {
    const me = await authService.getMe();
    setUser(me);
    setStatus("authenticated");
  }, []);

  const completeLogin = useCallback(async (auth: AuthResponseDto) => {
    setAuthTokens({
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
      expiresIn: auth.expiresIn,
      sessionId: auth.sessionId,
    });
    const me = await authService.getMe();
    setUser(me);
    setStatus("authenticated");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session even if backend session was already revoked
    } finally {
      forceUnauthenticated();
    }
  }, [forceUnauthenticated]);

  const signOutAll = useCallback(async () => {
    try {
      await authService.logoutAll();
    } catch {
      // Clear local session even if backend call fails
    } finally {
      forceUnauthenticated();
    }
  }, [forceUnauthenticated]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      completeLogin,
      refreshUser,
      signOut,
      signOutAll,
    }),
    [status, user, completeLogin, refreshUser, signOut, signOutAll],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
