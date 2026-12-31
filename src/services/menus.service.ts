import { apiRequest } from "@/lib/api/client";
import type { CreateMenuDto, MenuDto, UpdateMenuDto } from "@/types/menus";

export function listMenus(signal?: AbortSignal) {
  return apiRequest<MenuDto[]>("/api/v1/menus", { signal });
}

export function getMenuById(id: string, signal?: AbortSignal) {
  return apiRequest<MenuDto>(`/api/v1/menus/${id}`, { signal });
}

export function createMenu(dto: CreateMenuDto) {
  return apiRequest<MenuDto>("/api/v1/menus", {
    method: "POST",
    body: dto,
  });
}

export function updateMenu(id: string, dto: UpdateMenuDto) {
  return apiRequest<MenuDto>(`/api/v1/menus/${id}`, {
    method: "PUT",
    body: dto,
  });
}

export function deleteMenu(id: string) {
  return apiRequest<void>(`/api/v1/menus/${id}`, {
    method: "DELETE",
  });
}
