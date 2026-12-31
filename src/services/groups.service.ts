import { apiRequest } from "@/lib/api/client";
import type {
  CreateGroupDto,
  GroupDto,
  GroupMemberDto,
  GroupMenuDto,
  UpdateGroupDto,
} from "@/types/groups";

export function listGroups(signal?: AbortSignal) {
  return apiRequest<GroupDto[]>("/api/v1/groups", { signal });
}

export function getGroupById(id: string, signal?: AbortSignal) {
  return apiRequest<GroupDto>(`/api/v1/groups/${id}`, { signal });
}

export function createGroup(dto: CreateGroupDto) {
  return apiRequest<GroupDto>("/api/v1/groups", {
    method: "POST",
    body: dto,
  });
}

export function updateGroup(id: string, dto: UpdateGroupDto) {
  return apiRequest<GroupDto>(`/api/v1/groups/${id}`, {
    method: "PUT",
    body: dto,
  });
}

export function deleteGroup(id: string) {
  return apiRequest<void>(`/api/v1/groups/${id}`, {
    method: "DELETE",
  });
}

export function listGroupMembers(groupId: string, signal?: AbortSignal) {
  return apiRequest<GroupMemberDto[]>(`/api/v1/groups/${groupId}/users`, { signal });
}

export function addGroupMember(groupId: string, userId: string) {
  return apiRequest<void>(`/api/v1/groups/${groupId}/users`, {
    method: "POST",
    body: { userId },
  });
}

export function removeGroupMember(groupId: string, userId: string) {
  return apiRequest<void>(`/api/v1/groups/${groupId}/users/${userId}`, {
    method: "DELETE",
  });
}

export function addGroupMembersBulk(groupId: string, userIds: string[]) {
  return apiRequest<void>(`/api/v1/groups/${groupId}/users/bulk`, {
    method: "POST",
    body: { userIds },
  });
}

export function removeGroupMembersBulk(groupId: string, userIds: string[]) {
  return apiRequest<void>(`/api/v1/groups/${groupId}/users/bulk`, {
    method: "DELETE",
    body: { userIds },
  });
}

export function listAvailableGroupMenus(signal?: AbortSignal) {
  return apiRequest<GroupMenuDto[]>("/api/v1/groups/available-menus", { signal });
}

export function getGroupMenuAccess(groupId: string, signal?: AbortSignal) {
  return apiRequest<string[]>(`/api/v1/groups/${groupId}/menu-access`, { signal });
}

export function updateGroupMenuAccess(groupId: string, menuIds: string[]) {
  return apiRequest<void>(`/api/v1/groups/${groupId}/menu-access`, {
    method: "PUT",
    body: { menuIds },
  });
}
