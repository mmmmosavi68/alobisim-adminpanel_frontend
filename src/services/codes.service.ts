import { apiRequest } from "@/lib/api/client";
import type { CodeDto, CreateCodeDto, UpdateCodeDto } from "@/types/codes";

export function listAllCodes(signal?: AbortSignal) {
  return apiRequest<CodeDto[]>("/api/v1/codes", { signal });
}

export function getCodeById(id: number, signal?: AbortSignal) {
  return apiRequest<CodeDto>(`/api/v1/codes/${id}`, { signal });
}

export function getCodeGroups(signal?: AbortSignal) {
  return apiRequest<CodeDto[]>("/api/v1/codes/groups", { signal });
}

export function getCodeItemsByPrimaryCode(primaryCode: number, signal?: AbortSignal) {
  return apiRequest<CodeDto[]>(`/api/v1/codes/groups/${primaryCode}/items`, { signal });
}

export function getManagementCodeGroups(signal?: AbortSignal) {
  return apiRequest<CodeDto[]>("/api/v1/codes/management/groups", { signal });
}

export function getManagementCodeItems(groupId: number, signal?: AbortSignal) {
  return apiRequest<CodeDto[]>(`/api/v1/codes/management/groups/${groupId}/items`, { signal });
}

export function createCode(dto: CreateCodeDto) {
  return apiRequest<CodeDto>("/api/v1/codes", {
    method: "POST",
    body: dto,
  });
}

export function updateCode(id: number, dto: UpdateCodeDto) {
  return apiRequest<CodeDto>(`/api/v1/codes/${id}`, {
    method: "PUT",
    body: dto,
  });
}

export function deleteCode(id: number) {
  return apiRequest<void>(`/api/v1/codes/${id}`, {
    method: "DELETE",
  });
}
