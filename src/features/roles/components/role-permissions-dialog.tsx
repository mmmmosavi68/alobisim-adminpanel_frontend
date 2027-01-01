import {
  ChevronDown,
  ChevronLeft,
  Folder,
  FolderOpen,
  Loader2,
  Menu as MenuIcon,
  Save,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import { getRolePermissions, setRolePermissions } from "@/services/roles.service";
import { getUserAvailableMenus } from "@/services/users.service";
import type { RoleAdminDto } from "@/types/ecommerce";
import type { UserAvailableMenuDto } from "@/types/users";

type MenuNode = UserAvailableMenuDto & { children: MenuNode[] };

function buildMenuTree(menus: UserAvailableMenuDto[]): MenuNode[] {
  const nodes = new Map<string, MenuNode>(
    menus.map((m) => [m.id, { ...m, children: [] }]),
  );
  const roots: MenuNode[] = [];
  for (const menu of menus) {
    const node = nodes.get(menu.id)!;
    const parent = menu.parentId ? nodes.get(menu.parentId) : undefined;
    if (!parent || parent.id === menu.id) roots.push(node);
    else parent.children.push(node);
  }
  function sortNodes(list: MenuNode[]) {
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

function collectSubtreeIds(node: MenuNode): string[] {
  return [node.id, ...node.children.flatMap(collectSubtreeIds)];
}

function filterMenuTree(nodes: MenuNode[], query: string): MenuNode[] {
  if (!query.trim()) return nodes;
  return nodes.reduce<MenuNode[]>((acc, node) => {
    const children = filterMenuTree(node.children, query);
    if (matchesSearch(query, node.menuTitle, node.path) || children.length > 0) {
      acc.push({ ...node, children });
    }
    return acc;
  }, []);
}

export function RolePermissionsDialog({
  open,
  onOpenChange,
  role,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleAdminDto | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="flex max-h-[85dvh] flex-col">
        <DialogHeader>
          <DialogTitle>مجوزهای منوی نقش {role?.nameFa ?? ""}</DialogTitle>
          <DialogDescription>
            منوها و عملیات‌های مجاز برای نقش «{role?.nameFa ?? ""}» ({role?.nameEn ?? ""}) را انتخاب کنید.
          </DialogDescription>
        </DialogHeader>

        {open && role ? (
          <RolePermissionsBody
            key={role.id}
            role={role}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function RolePermissionsBody({
  role,
  onClose,
}: {
  role: RoleAdminDto;
  onClose: () => void;
}) {
  const { formatNumber } = useI18n();
  const { notifyError } = useApiError();
  const { reload: reloadPermissions } = usePermissionContext();
  const { allowed: canEdit } = usePermission("Roles", "SetPermissions");

  const [menus, setMenus] = useState<UserAvailableMenuDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      getUserAvailableMenus(controller.signal),
      getRolePermissions(role.id, controller.signal),
    ])
      .then(([available, assigned]) => {
        if (controller.signal.aborted) return;
        setMenus(available);
        setSelectedIds(new Set(assigned));
        const initExpanded: Record<string, boolean> = {};
        for (const item of available) {
          if (!item.parentId) initExpanded[item.id] = true;
        }
        setExpanded(initExpanded);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        notifyError(err);
        setLoading(false);
      });

    return () => controller.abort();
  }, [role.id, notifyError]);

  const tree = useMemo(() => buildMenuTree(menus), [menus]);
  const filteredTree = useMemo(() => filterMenuTree(tree, search), [tree, search]);

  function toggleNode(node: MenuNode, checked: boolean) {
    if (!canEdit) return;
    const ids = collectSubtreeIds(node);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    try {
      await setRolePermissions(role.id, Array.from(selectedIds));
      reloadPermissions();
      toast.success("مجوزهای نقش با موفقیت ذخیره شد.");
      onClose();
    } catch (error) {
      notifyError(error);
    } finally {
      setSaving(false);
    }
  }

  function renderNodes(nodes: MenuNode[], depth = 0) {
    return nodes.map((node) => {
      const hasChildren = node.children.length > 0;
      const isExpanded = search.trim() ? true : (expanded[node.id] ?? false);
      const isChecked = selectedIds.has(node.id);

      return (
        <div key={node.id} className="space-y-1">
          <div
            className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-muted/60"
            style={{ paddingInlineStart: `${depth * 20 + 8}px` }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setExpanded((p) => ({ ...p, [node.id]: !isExpanded }))}
                className="grid size-6 shrink-0 place-items-center rounded hover:bg-accent"
              >
                {isExpanded ? (
                  <ChevronDown className="size-4" aria-hidden />
                ) : (
                  <ChevronLeft className="size-4 ltr:rotate-180" aria-hidden />
                )}
              </button>
            ) : (
              <span className="size-6 shrink-0" />
            )}

            <Checkbox
              checked={isChecked}
              disabled={!canEdit}
              onCheckedChange={(next) => toggleNode(node, Boolean(next))}
            />

            {hasChildren ? (
              isExpanded ? (
                <FolderOpen className="size-4 shrink-0 text-primary" aria-hidden />
              ) : (
                <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )
            ) : (
              <MenuIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            )}

            <span className="min-w-0 flex-1 truncate text-sm">{node.menuTitle}</span>
            {node.pageCode != null ? (
              <span className="text-[11px] tabular-nums text-muted-foreground">
                #{formatNumber(node.pageCode, { useGrouping: false })}
              </span>
            ) : null}
          </div>

          {hasChildren && isExpanded ? <div>{renderNodes(node.children, depth + 1)}</div> : null}
        </div>
      );
    });
  }

  return (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو در منوها و دسترسی‌ها…"
          className="ps-9"
        />
      </div>

      <div className="min-h-60 flex-1 overflow-y-auto rounded-lg border p-2">
        {loading ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : filteredTree.length > 0 ? (
          renderNodes(filteredTree)
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">منویی یافت نشد.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="text-xs text-muted-foreground">
          {formatNumber(selectedIds.size)} مورد انتخاب شده
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            بستن
          </Button>
          {canEdit ? (
            <Button type="button" disabled={loading || saving} onClick={() => void handleSave()}>
              {saving ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              ذخیره مجوزها
            </Button>
          ) : null}
        </div>
      </div>
    </>
  );
}
