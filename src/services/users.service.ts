import { apiRequest } from "@/lib/api/client";
import type { PagedResult } from "@/types/api";
import type {
  CreateUserDto,
  UpdateUserDto,
  UserAvailableMenuDto,
  UserQuery,
  UserSelectDto,
} from "@/types/users";

export function listUsers(query: UserQuery, signal?: AbortSignal) {
  return apiRequest<PagedResult<UserSelectDto>>("/api/v1/users", {
    query: {
      pageNumber: query.pageNumber,
      pageSize: query.pageSize,
      search: query.search,
      isActive: query.isActive,
      roleId: query.roleId,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    },
    signal,
  });
}

export function getUserById(id: string, signal?: AbortSignal) {
  return apiRequest<UserSelectDto>(`/api/v1/users/${id}`, { signal });
}

export function createUser(dto: CreateUserDto) {
  return apiRequest<UserSelectDto>("/api/v1/users", {
    method: "POST",
    body: dto,
  });
}

export function updateUser(id: string, dto: UpdateUserDto) {
  return apiRequest<UserSelectDto>(`/api/v1/users/${id}`, {
    method: "PUT",
    body: dto,
  });
}

export function deleteUser(id: string) {
  return apiRequest<void>(`/api/v1/users/${id}`, {
    method: "DELETE",
  });
}

export function getUserAvailableMenus(signal?: AbortSignal) {
  return apiRequest<UserAvailableMenuDto[]>("/api/v1/usermanagement/available-menus", {
    signal,
  });
}

export function getUserMenuAccess(id: string, signal?: AbortSignal) {
  return apiRequest<string[]>(`/api/v1/usermanagement/${id}/menu-access`, {
    signal,
  });
}

export function updateUserMenuAccess(id: string, menuIds: string[]) {
  return apiRequest<void>(`/api/v1/usermanagement/${id}/menu-access`, {
    method: "PUT",
    body: { menuIds },
  });
}

export function bulkDeactivateUsers(userIds: string[]) {
  return apiRequest<void>("/api/v1/usermanagement/bulk/deactivate", {
    method: "POST",
    body: { userIds },
  });
}

export function bulkDeleteUsers(userIds: string[]) {
  return apiRequest<void>("/api/v1/usermanagement/bulk", {
    method: "DELETE",
    body: { userIds },
  });
}
