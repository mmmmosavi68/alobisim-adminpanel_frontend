import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/constants/endpoints";
import type { RoleAdminDto, RoleInput } from "@/types/ecommerce";
import type { RoleDto } from "@/types/users";

export function listRoles(signal?: AbortSignal) {
  return apiRequest<RoleDto[]>(API_ENDPOINTS.roles.active, { signal });
}

export function listManageRoles(signal?: AbortSignal) {
  return apiRequest<RoleAdminDto[]>(API_ENDPOINTS.roles.manage, { signal });
}

export function createRole(input: RoleInput) {
  return apiRequest<RoleAdminDto>(API_ENDPOINTS.roles.create, {
    method: "POST",
    body: input,
  });
}

export function updateRole(id: number, input: RoleInput) {
  return apiRequest<RoleAdminDto>(API_ENDPOINTS.roles.byId(id), {
    method: "PUT",
    body: input,
  });
}

export function setRoleStatus(id: number, isActive: boolean) {
  return apiRequest<void>(API_ENDPOINTS.roles.status(id), {
    method: "PUT",
    body: { isActive },
  });
}

export function getRolePermissions(id: number, signal?: AbortSignal) {
  return apiRequest<string[]>(API_ENDPOINTS.roles.permissions(id), { signal });
}

export function setRolePermissions(id: number, menuIds: string[]) {
  return apiRequest<void>(API_ENDPOINTS.roles.permissions(id), {
    method: "PUT",
    body: { menuIds },
  });
}
