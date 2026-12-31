import { apiRequest } from "@/lib/api/client";
import type { MenuPermissionDto } from "@/types/permissions";

export function getMyPermissions(signal?: AbortSignal) {
  return apiRequest<MenuPermissionDto[]>("/api/v1/permissions/me", { signal });
}
