/**
 * Implemented frontend routes.
 * Used to filter dynamic backend menu items so no broken navigation link is ever exposed.
 */
export const IMPLEMENTED_ROUTES = new Set<string>([
  "/dashboard",
  "/users",
  "/roles",
  "/groups",
  "/menus",
  "/codes",
  "/audit-logs",
  "/sessions",
  "/api-test",
  "/products",
  "/categories",
  "/brands",
  "/orders",
  "/inventory",
  "/store-settings",
  "/specifications",
  "/payments",
  "/shipping",
  "/coupons",
  "/promotions",
  "/customers",
  "/reviews",
  "/media",
  "/banners",
  "/featured",
  "/articles",
  "/newsletter",
  "/notifications",
  "/requests",
  "/faqs",
  "/reports",
  "/support",
]);

export function normalizeRoutePath(path: string | null | undefined): string {
  if (!path) return "";
  const clean = path.split("?")[0].split("#")[0].trim();
  if (clean === "/") return "/";
  return clean.replace(/\/+$/, "");
}

export function isImplementedRoute(path: string | null | undefined): boolean {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return false;
  return IMPLEMENTED_ROUTES.has(normalizeRoutePath(path));
}

export function safeReturnUrl(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw || raw.length > 512) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  const clean = normalizeRoutePath(raw);
  return IMPLEMENTED_ROUTES.has(clean) ? raw : fallback;
}
