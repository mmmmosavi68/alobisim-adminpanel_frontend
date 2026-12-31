import {
  Ellipsis,
  ListChecks,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRoundCog,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/data-states";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermission } from "@/features/permissions/use-permission";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ApiError, ApiStatus } from "@/lib/api/errors";
import { useI18n } from "@/lib/i18n/i18n-context";
import { deleteGroup, listGroups } from "@/services/groups.service";
import type { GroupDto } from "@/types/groups";
import { GroupFormDialog } from "./group-form-dialog";
import { GroupMembersDialog } from "./group-members-dialog";
import { GroupMenuAccessDialog } from "./group-menu-access-dialog";

export function GroupsTable() {
  const { t, dir, formatNumber } = useI18n();

  const canCreate = usePermission("Groups", "Create").allowed;
  const canUpdate = usePermission("Groups", "Update").allowed;
  const canDelete = usePermission("Groups", "Delete").allowed;
  const canMembers = usePermission("Groups", "GetUsers").allowed;
  const canMenuAccess = usePermission("Groups", "UpdateMenuAccess").allowed;

  const { data, loading, failed, error, reload } = useRemoteData("groups", listGroups);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupDto | null>(null);
  const [membersGroup, setMembersGroup] = useState<GroupDto | null>(null);
  const [menuGroup, setMenuGroup] = useState<GroupDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GroupDto | null>(null);

  const isForbidden = error instanceof ApiError && error.status === ApiStatus.Forbidden;

  const filteredRows = useMemo(() => {
    if (!data) return undefined;
    if (statusFilter === "all") return data;
    return data.filter((g) => (statusFilter === "active" ? g.isActive : !g.isActive));
  }, [data, statusFilter]);

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteGroup(deleteTarget.id);
    toast.success(t("groups.toast.deleted"));
    setDeleteTarget(null);
    reload();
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

  const columns: DataTableColumn<GroupDto>[] = [
    {
      id: "groupName",
      header: t("groups.columns.name"),
      cell: (row) => <span className="font-medium">{row.groupName}</span>,
      sortValue: (row) => row.groupName,
    },
    {
      id: "userCount",
      header: t("groups.columns.userCount"),
      cell: (row) => <span className="tabular-nums">{formatNumber(row.userCount)}</span>,
      sortValue: (row) => row.userCount,
    },
    {
      id: "isActive",
      header: t("groups.columns.status"),
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
    {
      id: "createdDate",
      header: t("groups.columns.createdDate"),
      cell: (row) => <DateDisplay value={row.createdDate} mode="date" className="text-xs text-muted-foreground" />,
      sortValue: (row) => row.createdDate,
      hideOnMobile: true,
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={filteredRows}
        getRowId={(r) => r.id}
        caption={t("groups.title")}
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.groupName]}
        searchPlaceholder={t("groups.searchPlaceholder")}
        empty={{
          icon: <ShieldCheck className="size-5" aria-hidden />,
          title: t("groups.empty.title"),
          description: t("groups.empty.description"),
        }}
        toolbar={
          <>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as "all" | "active" | "inactive")}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.allOption")}</SelectItem>
                <SelectItem value="active">{t("common.status.active")}</SelectItem>
                <SelectItem value="inactive">{t("common.status.inactive")}</SelectItem>
              </SelectContent>
            </Select>
            {canCreate ? (
              <Button
                type="button"
                onClick={() => {
                  setEditingGroup(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden />
                {t("groups.create")}
              </Button>
            ) : null}
          </>
        }
        actions={(row) => (
          <DropdownMenu dir={dir}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`${t("common.actions")}: ${row.groupName}`}>
                <Ellipsis className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canMembers ? (
                <DropdownMenuItem onSelect={() => setMembersGroup(row)}>
                  <UserRoundCog className="size-4" aria-hidden />
                  {t("groups.actions.members")}
                </DropdownMenuItem>
              ) : null}
              {canMenuAccess ? (
                <DropdownMenuItem onSelect={() => setMenuGroup(row)}>
                  <ListChecks className="size-4" aria-hidden />
                  {t("groups.actions.menuAccess")}
                </DropdownMenuItem>
              ) : null}
              {canUpdate ? (
                <DropdownMenuItem
                  onSelect={() => {
                    setEditingGroup(row);
                    setFormOpen(true);
                  }}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t("common.edit")}
                </DropdownMenuItem>
              ) : null}
              {canDelete ? (
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleteTarget(row)}>
                  <Trash2 className="size-4" aria-hidden />
                  {t("common.delete")}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <GroupFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        group={editingGroup}
        onSaved={reload}
      />

      <GroupMembersDialog
        open={membersGroup !== null}
        onOpenChange={(open) => {
          if (!open) setMembersGroup(null);
        }}
        group={membersGroup}
        onChanged={reload}
      />

      <GroupMenuAccessDialog
        open={menuGroup !== null}
        onOpenChange={(open) => {
          if (!open) setMenuGroup(null);
        }}
        group={menuGroup}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("groups.deleteDialog.title")}
        description={t("groups.deleteDialog.description", {
          name: deleteTarget?.groupName ?? "",
        })}
        confirmLabel={t("groups.deleteDialog.confirm")}
        onConfirm={handleDelete}
      />
    </>
  );
}
