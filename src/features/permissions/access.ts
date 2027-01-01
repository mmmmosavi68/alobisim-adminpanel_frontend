import type { MenuPermissionDto } from "@/types/permissions";

export type Requirement = { controller: string; action: string };

export function hasPermission(items: ReadonlyArray<MenuPermissionDto>, controller: string, action: string): boolean {
  const c = controller.toLowerCase();
  const a = action.toLowerCase();
  return items.some((i) => i.controllerName?.toLowerCase() === c && i.actionName?.toLowerCase() === a);
}

export function hasAny(items: ReadonlyArray<MenuPermissionDto>, required: ReadonlyArray<Requirement>): boolean {
  return required.some((r) => hasPermission(items, r.controller, r.action));
}
