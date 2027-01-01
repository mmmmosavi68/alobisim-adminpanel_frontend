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
  // When permission retrieval fails, expose only the user's own session page.
  // Administrative navigation must never be inferred or granted by a fallback.
  { id: "fb-sessions", link: "/sessions", menuTitle: "نشست‌های فعال", enTitle: "Active Sessions", icon: "history" },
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
    if (node.menuTitle.trim() === "منوها" && node.parentId == null) {
      return node.children;
    }
    return [node];
  });
}


/**
 * Simplifies backend menu wrappers and removes duplicate navigable routes.
 *
 * Some backend menu definitions use a group (for example, "برندها")
 * containing a single child named "فهرست" that owns the actual route.
 * In that case the route is promoted to the group so the sidebar does
 * not display an unnecessary extra level.
 */
export function simplifyMenuTree(nodes: MenuNode[]): MenuNode[] {
  const simplify = (items: MenuNode[]): MenuNode[] =>
    items.map((node) => {
      let children = simplify(node.children ?? []);
      let result: MenuNode = { ...node, children };

      if (
        children.length === 1 &&
        children[0].menuTitle.trim() === "فهرست" &&
        isValidLink(children[0].link)
      ) {
        const listNode = children[0];
        result = {
          ...result,
          link: listNode.link,
          children: listNode.children,
        };
      }

      return result;
    });

  const seenRoutes = new Set<string>();
  const deduplicate = (items: MenuNode[]): MenuNode[] =>
    items.reduce<MenuNode[]>((result, node) => {
      const children = deduplicate(node.children);
      const isNavigableLeaf = children.length === 0 && isValidLink(node.link);

      if (isNavigableLeaf) {
        const route = normalizePath(node.link);
        if (seenRoutes.has(route)) return result;
        seenRoutes.add(route);
      }

      // Do not retain empty, non-navigable groups.
      if (children.length === 0 && !isNavigableLeaf) return result;

      result.push({ ...node, children });
      return result;
    }, []);

  return deduplicate(simplify(nodes));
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
