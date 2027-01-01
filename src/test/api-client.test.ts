import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.stubGlobal("window", globalThis);
vi.stubGlobal("sessionStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

const client = await import("@/lib/api/client");
const tokens = await import("@/lib/auth/token-store");
const { ApiError } = await import("@/lib/api/errors");

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const ok = (data: unknown) => json(200, { isSuccess: true, statusCode: 0, data });
const login = (access: string) => tokens.setAuthTokens({ accessToken: access, refreshToken: "r1", expiresIn: 900, sessionId: "s" });
const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  store.clear();
  tokens.clearAuthTokens();
});
afterEach(() => {
  client.setOnForbidden(null);
  client.setOnUnauthorized(null);
});

describe("api client", () => {
  it("sends the bearer token, skips empty query values and unwraps ApiResult", async () => {
    login("a1");
    fetchMock.mockResolvedValue(ok([1]));
    await expect(client.apiRequest("/api/v1/admin/brands", { query: { page: 1, search: "" } })).resolves.toEqual([1]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/admin\/brands\?page=1$/);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer a1");
  });

  it("refreshes through the ADMIN endpoint after 401 and retries once", async () => {
    login("old");
    fetchMock
      .mockResolvedValueOnce(json(401, { isSuccess: false, statusCode: 6 }))
      .mockResolvedValueOnce(ok({ accessToken: "new", refreshToken: "r2", expiresIn: 900, sessionId: "s" }))
      .mockResolvedValueOnce(ok("done"));
    await expect(client.apiRequest("/api/v1/users")).resolves.toBe("done");
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/v1\/admin\/auth\/refresh$/);
    expect(tokens.getRefreshToken()).toBe("r2");
  });

  it("ends the session when refresh is rejected", async () => {
    login("old");
    const onUnauthorized = vi.fn();
    client.setOnUnauthorized(onUnauthorized);
    fetchMock.mockImplementation(async () => json(401, { isSuccess: false, statusCode: 6 }));
    await expect(client.apiRequest("/api/v1/users")).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalled();
    expect(tokens.getRefreshToken()).toBeNull();
  });

  it("surfaces the server message and notifies on 403", async () => {
    login("a");
    const onForbidden = vi.fn();
    client.setOnForbidden(onForbidden);
    fetchMock.mockResolvedValue(json(403, { isSuccess: false, statusCode: 8, message: "ممنوع" }));
    await expect(client.apiRequest("/api/v1/admin/faqs")).rejects.toMatchObject({ status: 403, message: "ممنوع" });
    expect(onForbidden).toHaveBeenCalledOnce();
  });

  it("reports network failures without pretending success", async () => {
    login("a");
    fetchMock.mockRejectedValue(new TypeError("offline"));
    await expect(client.apiRequest("/api/v1/users")).rejects.toMatchObject({ status: 0 });
  });
});
