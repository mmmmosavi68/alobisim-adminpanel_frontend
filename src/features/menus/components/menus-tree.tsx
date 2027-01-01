import {
  ChevronDown,
  ChevronLeft,
  Folder,
  FolderOpen,
  Network,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { MenuIcon } from "@/components/layout/sidebar/menu-icons";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/shared/data-states";
import { LoadingState } from "@/components/shared/loading-state";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { usePermission } from "@/features/permissions/use-permission";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ApiError, ApiStatus } from "@/lib/api/errors";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import { deleteMenu, listMenus } from "@/services/menus.service";
import type { MenuDto } from "@/types/menus";
import { MenuFormSheet } from "./menu-form-sheet";

type MenuTreeNode = MenuDto & { children: MenuTreeNode[] };

function hasParentCycle(menuId: string, menusById: Map<string, MenuDto>): boolean {
  const visited = new Set<string>();
  let currentId: string | null | undefined = menuId;
  while (currentId) {
    if (visited.has(currentId)) return true;
    visited.add(currentId);
    currentId = menusById.get(currentId)?.parentId ?? null;
  }
  return false;
}

function buildMenuTree(menus: MenuDto[]): MenuTreeNode[] {
  const byId = new Map(menus.map((m) => [m.id, m]));
  const nodes = new Map<string, MenuTreeNode>(menus.map((m) => [m.id, { ...m, children: [] }]));
  const roots: MenuTreeNode[] = [];

  for (const menu of menus) {
    const node = nodes.get(menu.id)!;
    const pid = menu.parentId;
    if (!pid || pid === menu.id || !byId.has(pid) || hasParentCycle(menu.id, byId)) {
      roots.push(node);
    } else {
      nodes.get(pid)!.children.push(node);
    }
  }

  function sortNodes(list: MenuTreeNode[]) {
    list.sort(
      (a, b) =>
        (a.pageCode ?? Number.MAX_SAFE_INTEGER) -
        (b.pageCode ?? Number.MAX_SAFE_INTEGER),
    );
    list.forEach((n) => sortNodes(n.children));
  }
  sortNodes(roots);
  return roots;
}

function filterTree(nodes: MenuTreeNode[], search: string): MenuTreeNode[] {
  if (!search.trim()) return nodes;
  return nodes.reduce<MenuTreeNode[]>((acc, node) => {
    const children = filterTree(node.children, search);
    if (
      matchesSearch(search, node.menuTitle, node.controllerName, node.actionName, node.link) ||
      children.length > 0
    ) {
      acc.push({ ...node, children });
    }
    return acc;
  }, []);
}

export function MenusTree() {
  const { t, formatNumber } = useI18n();
  const canCreate = usePermission("Menus", "Create").allowed;
  const canUpdate = usePermission("Menus", "Update").allowed;
  const canDelete = usePermission("Menus", "Delete").allowed;

  const { reload: reloadPermissions } = usePermissionContext();
  const { data, loading, failed, error, reload } = useRemoteData("menus", listMenus);

  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuDto | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuDto | null>(null);

  const isForbidden = error instanceof ApiError && error.status === ApiStatus.Forbidden;

  const tree = useMemo(() => buildMenuTree(data ?? []), [data]);
  const filteredTree = useMemo(() => filterTree(tree, search), [tree, search]);

  function setAllExpanded(val: boolean) {
    const map: Record<string, boolean> = {};
    for (const item of data ?? []) map[item.id] = val;
    setExpanded(map);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteMenu(deleteTarget.id);
    toast.success(t("menus.toast.deleted"));
    setDeleteTarget(null);
    reload();
    reloadPermissions();
  }

  if (isForbidden) {
    return (
      <EmptyState
        icon={<ShieldAlert className="size-5 text-destructive" aria-hidden />}
        title={t("common.forbiddenTitle")}
        description={t("common.forbiddenDescription")}
      />
    );
  }

  function renderNodes(nodes: MenuTreeNode[], depth = 0) {
    return nodes.map((node) => {
      const hasChildren = node.children.length > 0;
      const isExpanded = search.trim() ? true : (expanded[node.id] ?? depth === 0);

      return (
        <div key={node.id} className="space-y-1">
          <div
            className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2 transition-colors hover:bg-muted/40"
            style={{ marginInlineStart: `${depth * 20}px` }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setExpanded((p) => ({ ...p, [node.id]: !isExpanded }))}
                className="grid size-7 shrink-0 place-items-center rounded-md hover:bg-accent"
              >
                {isExpanded ? (
                  <ChevronDown className="size-4" aria-hidden />
                ) : (
                  <ChevronLeft className="size-4 ltr:rotate-180" aria-hidden />
                )}
              </button>
            ) : (
              <span className="size-7 shrink-0" />
            )}

            {hasChildren ? (
              isExpanded ? (
                <FolderOpen className="size-4 shrink-0 text-primary" aria-hidden />
              ) : (
                <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )
            ) : (
              <MenuIcon name={node.icon} className="size-4 shrink-0 text-muted-foreground" />
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{node.menuTitle}</span>
                {node.pageCode != null ? (
                  <Badge variant="outline" className="text-[11px] tabular-nums">
                    #{formatNumber(node.pageCode, { useGrouping: false })}
                  </Badge>
                ) : null}
                {node.controllerName ? (
                  <Badge variant="secondary" dir="ltr" className="font-mono text-[11px]">
                    {node.controllerName}
                    {node.actionName ? `.${node.actionName}` : ""}
                  </Badge>
                ) : null}
                {node.link && node.link !== "No Link" ? (
                  <span dir="ltr" className="font-mono text-xs text-muted-foreground">
                    {node.link}
                  </span>
                ) : null}
                {!node.showMenu ? (
                  <Badge variant="warning" className="text-[11px]">
                    {t("menus.hiddenInMenu")}
                  </Badge>
                ) : null}
              </div>
            </div>

            <StatusBadge active={node.isActive} />

            <div className="flex items-center gap-1">
              {canCreate ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t("menus.createChild")}
                  onClick={() => {
                    setEditingMenu(null);
                    setDefaultParentId(node.id);
                    setSheetOpen(true);
                  }}
                >
                  <Plus className="size-4" aria-hidden />
                </Button>
              ) : null}
              {canUpdate ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t("common.edit")}
                  onClick={() => {
                    setEditingMenu(node);
                    setDefaultParentId(node.parentId ?? null);
                    setSheetOpen(true);
                  }}
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
              ) : null}
              {canDelete ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  title={t("common.delete")}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeleteTarget(node)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              ) : null}
            </div>
          </div>

          {hasChildren && isExpanded ? (
            <div className="space-y-1">{renderNodes(node.children, depth + 1)}</div>
          ) : null}
        </div>
      );
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-sm">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("menus.searchPlaceholder")}
          className="w-full sm:w-72"
        />

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setAllExpanded(true)}>
            {t("menus.expandAll")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setAllExpanded(false)}>
            {t("menus.collapseAll")}
          </Button>
          {canCreate ? (
            <Button
              type="button"
              onClick={() => {
                setEditingMenu(null);
                setDefaultParentId(null);
                setSheetOpen(true);
              }}
            >
              <Plus className="size-4" aria-hidden />
              {t("menus.createRoot")}
            </Button>
          ) : null}
        </div>
      </div>

      {loading && !data ? (
        <div className="rounded-xl border bg-card">
          <LoadingState rows={6} />
        </div>
      ) : failed ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={t("common.loadFailedDescription")}
          onRetry={reload}
        />
      ) : filteredTree.length === 0 ? (
        <EmptyState
          icon={<Network className="size-5" aria-hidden />}
          title={t("menus.empty.title")}
          description={t("menus.empty.description")}
        />
      ) : (
        <div className="space-y-1.5">{renderNodes(filteredTree)}</div>
      )}

      <MenuFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        menu={editingMenu}
        menus={data ?? []}
        defaultParentId={defaultParentId}
        onSaved={() => {
          reload();
          reloadPermissions();
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("menus.deleteDialog.title")}
        description={t("menus.deleteDialog.description", {
          name: deleteTarget?.menuTitle ?? "",
        })}
        confirmLabel={t("menus.deleteDialog.confirm")}
        onConfirm={handleDelete}
      />
    </div>
  );
}
