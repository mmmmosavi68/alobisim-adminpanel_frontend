import { apiRequest } from "@/lib/api/client";
import type { RoleDto } from "@/types/users";

export function listRoles(signal?: AbortSignal) {
  return apiRequest<RoleDto[]>("/api/v1/roles", { signal });
}
