import { useCallback } from "react";
import { usePermissionContext } from "./permission-provider";
import { hasPermission } from "./access";

/** `can("AdminBrands", "Create")` — فقط برای نمایش؛ مرجع نهایی بک‌اند است. */
export function useCan() {
  const { items } = usePermissionContext();
  return useCallback((controller: string, action: string) => hasPermission(items, controller, action), [items]);
}
