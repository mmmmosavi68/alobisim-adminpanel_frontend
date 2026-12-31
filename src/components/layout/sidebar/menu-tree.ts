import { isImplementedRoute, normalizeRoutePath } from "@/lib/constants/routes";
import { matchesSearch } from "@/lib/formatting/normalize";
import type { MenuPermissionDto } from "@/types/permissions";

export type MenuNode = MenuPermissionDto & {
  children: MenuNode[];
};

export type FallbackMenu = {
  id: string;
  link: string;
  menuTitle: string;
  enTitle: string;
  icon: string;
};

export const fallbackMenus: FallbackMenu[] = [
  { id: "fb-users", link: "/users", menuTitle: "مدیریت کاربران", enTitle: "Users", icon: "users" },
  { id: "fb-groups", link: "/groups", menuTitle: "گروه‌های دسترسی", enTitle: "Groups", icon: "shield-check" },
  { id: "fb-roles", link: "/roles", menuTitle: "نقش‌های سامانه", enTitle: "Roles", icon: "key" },
  { id: "fb-menus", link: "/menus", menuTitle: "فهرست منوها", enTitle: "Menus", icon: "network" },
  { id: "fb-codes", link: "/codes", menuTitle: "فهرست کدها", enTitle: "Base Codes", icon: "list" },
  { id: "fb-audit", link: "/audit-logs", menuTitle: "گزارش ممیزی", enTitle: "Audit Logs", icon: "file-search" },
  { id: "fb-sessions", link: "/sessions", menuTitle: "نشست‌های فعال", enTitle: "Active Sessions", icon: "history" },
  { id: "fb-api-test", link: "/api-test", menuTitle: "آزمایش API", enTitle: "API Test", icon: "flask-conical" },
];

export function normalizePath(path: string | null | undefined): string {
  return normalizeRoutePath(path);
}

export function isActivePath(pathname: string, href: string | null): boolean {
  if (!href || !href.startsWith("/") || href.startsWith("//")) return false;
  const current = normalizePath(pathname);
  const target = normalizePath(href);
  return current === target || current.startsWith(`${target}/`);
}

export function isValidLink(link: string | null | undefined): link is string {
  return isImplementedRoute(link);
}

function pruneUnimplemented(nodes: MenuNode[]): MenuNode[] {
  return nodes
    .map((node) => {
      const children = pruneUnimplemented(node.children ?? []);

      return {
        ...node,
        children,
      };
    })
    .filter((node) => {
      // منوی والد حتی بدون لینک باید باقی بماند
      if (node.children.length > 0) {
        return true;
      }

      // فقط منوهای قابل نمایش و دارای مسیر معتبر
      return node.showMenu && typeof node.link === "string" && node.link.startsWith("/") && node.link !== "/";
    });
}

export function buildMenuTree(items: MenuPermissionDto[]): MenuNode[] {
  const nodes = new Map<string, MenuNode>();

  for (const item of items) {
    if (!item.showMenu) continue;
    nodes.set(item.id, { ...item, children: [] });
  }

  const roots: MenuNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent && parent.id !== node.id) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const visited = new Set<string>();
  function sortAndValidate(itemsToSort: MenuNode[]) {
    itemsToSort.sort((a, b) => (a.pageCode ?? Number.MAX_SAFE_INTEGER) - (b.pageCode ?? Number.MAX_SAFE_INTEGER));
    for (const node of itemsToSort) {
      if (visited.has(node.id)) {
        node.children = [];
        continue;
      }
      visited.add(node.id);
      sortAndValidate(node.children);
    }
  }

  sortAndValidate(roots);
  for (const node of nodes.values()) {
    if (!visited.has(node.id)) {
      roots.push(node);
      sortAndValidate([node]);
    }
  }

  return pruneUnimplemented(roots);
}

export function removeMenuRoot(nodes: MenuNode[]): MenuNode[] {
  return nodes.flatMap((node) => {
    if (node.menuTitle.trim() === "منوها" && node.parentId === null) {
      return node.children;
    }
    return [node];
  });
}

export function filterMenuTree(nodes: MenuNode[], query: string): MenuNode[] {
  if (!query.trim()) return nodes;
  return nodes.reduce<MenuNode[]>((result, node) => {
    const filteredChildren = filterMenuTree(node.children, query);
    if (matchesSearch(query, node.menuTitle) || filteredChildren.length > 0) {
      result.push({ ...node, children: filteredChildren });
    }
    return result;
  }, []);
}

export function hasActiveChild(node: MenuNode, pathname: string): boolean {
  return node.children.some((child) => isActivePath(pathname, child.link) || hasActiveChild(child, pathname));
}

export function flattenNavigableMenus(nodes: MenuNode[]): MenuNode[] {
  const result: MenuNode[] = [];
  function visit(items: MenuNode[]) {
    for (const node of items) {
      if (isValidLink(node.link) && node.children.length === 0) {
        result.push(node);
      }
      visit(node.children);
    }
  }
  visit(nodes);
  return result;
}
