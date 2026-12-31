import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Ellipsis,
  Eye,
  ListChecks,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/shared/data-states";
import { DateDisplay } from "@/components/shared/date-display";
import { LoadingState } from "@/components/shared/loading-state";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/features/auth/auth-context";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ApiError, ApiStatus } from "@/lib/api/errors";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listRoles } from "@/services/roles.service";
import { deleteUser, getUserById, listUsers } from "@/services/users.service";
import type { SortDirection, UserQuery, UserSelectDto, UserSortField } from "@/types/users";
import { UserBulkActions } from "./user-bulk-actions";
import { UserDetailsDialog } from "./user-details-dialog";
import { UserFormDialog } from "./user-form-dialog";
import { UserMenuAccessDialog } from "./user-menu-access-dialog";

const PAGE_SIZE = 10;

function fullName(user: UserSelectDto) {
  return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.userName;
}

function initials(user: UserSelectDto) {
  const first = Array.from(user.firstName ?? "")[0];
  const last = Array.from(user.lastName ?? "")[0];
  if (first && last) return `${first}${last}`;
  return Array.from(user.userName).slice(0, 2).join("").toUpperCase();
}

export function UsersTable() {
  const { t, locale, dir } = useI18n();
  const { user: me } = useAuth();
  const { notifyError } = useApiError();

  const canCreate = usePermission("Users", "Create").allowed;
  const canUpdate = usePermission("Users", "Update").allowed;
  const canDelete = usePermission("Users", "Delete").allowed;
  const canDetails = usePermission("Users", "GetById").allowed;
  const canMenuAccess = usePermission("UserManagement", "UpdateMenuAccess").allowed;
  const canBulkDeactivate = usePermission("UserManagement", "BulkDeactivate").allowed;
  const canBulkDelete = usePermission("UserManagement", "BulkDelete").allowed;
  const canBulkSelect = canBulkDeactivate || canBulkDelete;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput, 300);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [roleId, setRoleId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<UserSortField>("createdDate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [formUser, setFormUser] = useState<UserSelectDto | null>(null);
  const [detailsUser, setDetailsUser] = useState<UserSelectDto | null>(null);
  const [menuAccessUser, setMenuAccessUser] = useState<UserSelectDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserSelectDto | null>(null);

  const query = useMemo<UserQuery>(
    () => ({
      pageNumber: page,
      pageSize: PAGE_SIZE,
      search: search.trim() || undefined,
      isActive: statusFilter === "all" ? undefined : statusFilter === "active",
      roleId,
      sortBy,
      sortDirection,
    }),
    [page, search, statusFilter, roleId, sortBy, sortDirection],
  );

  const { data, failed, error, loading, reload } = useRemoteData(
    JSON.stringify(query),
    (signal) => listUsers(query, signal),
  );

  const {
    data: roles,
    failed: rolesFailed,
    reload: reloadRoles,
  } = useRemoteData("roles", listRoles);

  const isForbidden = error instanceof ApiError && error.status === ApiStatus.Forbidden;
  const rows = data?.items ?? [];
  const total = data?.totalCount ?? 0;

  const selectableUsers = rows.filter((u) => u.id !== me?.id);
  const allSelectableSelected =
    selectableUsers.length > 0 && selectableUsers.every((u) => selectedIds.includes(u.id));

  function toggleSort(field: UserSortField) {
    if (sortBy === field) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDirection("asc");
    }
    setPage(1);
  }

  function renderSortIcon(field: UserSortField) {
    if (sortBy !== field) return <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />;
    return sortDirection === "asc" ? (
      <ArrowUp className="size-3.5" aria-hidden />
    ) : (
      <ArrowDown className="size-3.5" aria-hidden />
    );
  }

  async function handleOpenEdit(row: UserSelectDto) {
    try {
      const fresh = await getUserById(row.id);
      setFormUser(fresh);
      setFormOpen(true);
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleOpenDetails(row: UserSelectDto) {
    try {
      const fresh = await getUserById(row.id);
      setDetailsUser(fresh);
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteUser(deleteTarget.id);
    toast.success(t("users.toast.deleted"));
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

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <SearchInput
            value={searchInput}
            onChange={(val) => {
              setSearchInput(val);
              setPage(1);
            }}
            placeholder={t("users.searchPlaceholder")}
            className="w-full sm:w-72"
          />

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val as "all" | "active" | "inactive");
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("users.allStatuses")}</SelectItem>
              <SelectItem value="active">{t("users.status.active")}</SelectItem>
              <SelectItem value="inactive">{t("users.status.inactive")}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={roleId != null ? String(roleId) : "all"}
            onValueChange={(val) => {
              setRoleId(val === "all" ? null : Number(val));
              setPage(1);
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("users.allRoles")}</SelectItem>
              {(roles ?? []).map((role) => (
                <SelectItem key={role.id} value={String(role.id)}>
                  {locale === "fa" ? role.nameFa : role.nameEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="ms-auto flex flex-wrap items-center gap-2">
            <UserBulkActions
              selectedIds={selectedIds}
              onClearSelection={() => setSelectedIds([])}
              onCompleted={reload}
            />

            {canCreate ? (
              <Button
                type="button"
                onClick={() => {
                  setFormUser(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden />
                {t("users.create")}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Body */}
        {loading && !data ? (
          <LoadingState />
        ) : failed ? (
          <div className="p-4">
            <ErrorState
              title={t("common.loadFailed")}
              description={t("common.loadFailedDescription")}
              onRetry={reload}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Users className="size-5" aria-hidden />}
              title={t("users.empty.title")}
              description={t("users.empty.description")}
            />
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : undefined}>
            <Table aria-label={t("users.title")}>
              <TableHeader>
                <TableRow>
                  {canBulkSelect ? (
                    <TableHead className="w-10">
                      <Checkbox
                        checked={allSelectableSelected}
                        onCheckedChange={(checked) => {
                          setSelectedIds(checked ? selectableUsers.map((u) => u.id) : []);
                        }}
                      />
                    </TableHead>
                  ) : null}
                  <TableHead>{t("users.columns.user")}</TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("userName")}
                      className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                    >
                      {t("users.columns.username")}
                      {renderSortIcon("userName")}
                    </button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">{t("users.columns.phone")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("users.columns.roles")}</TableHead>
                  <TableHead>{t("users.columns.status")}</TableHead>
                  <TableHead className="hidden xl:table-cell">
                    <button
                      type="button"
                      onClick={() => toggleSort("lastLoginDate")}
                      className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                    >
                      {t("users.columns.lastLogin")}
                      {renderSortIcon("lastLoginDate")}
                    </button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    <button
                      type="button"
                      onClick={() => toggleSort("createdDate")}
                      className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                    >
                      {t("users.columns.createdDate")}
                      {renderSortIcon("createdDate")}
                    </button>
                  </TableHead>
                  <TableHead className="w-16 text-end">{t("users.columns.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const isSelf = row.id === me?.id;
                  const checked = selectedIds.includes(row.id);
                  return (
                    <TableRow key={row.id}>
                      {canBulkSelect ? (
                        <TableCell>
                          <Checkbox
                            disabled={isSelf}
                            checked={checked}
                            onCheckedChange={(next) => {
                              setSelectedIds((cur) =>
                                next ? [...new Set([...cur, row.id])] : cur.filter((id) => id !== row.id),
                              );
                            }}
                          />
                        </TableCell>
                      ) : null}
                      <TableCell>
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full border bg-muted text-xs font-medium">
                            {initials(row)}
                          </span>
                          <span className="truncate font-medium">{fullName(row)}</span>
                        </div>
                      </TableCell>
                      <TableCell dir="ltr" className="text-start font-mono text-xs">
                        {row.userName}
                      </TableCell>
                      <TableCell dir="ltr" className="hidden text-start md:table-cell">
                        {row.phoneNumber ?? "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {row.roles.map((r) => (
                            <Badge key={r.id} variant="secondary">
                              {locale === "fa" ? r.nameFa : r.nameEn}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          active={row.isActive}
                          activeLabel={t("users.status.active")}
                          inactiveLabel={t("users.status.inactive")}
                        />
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">
                        <DateDisplay value={row.lastLoginDate} />
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                        <DateDisplay value={row.createdDate} mode="date" />
                      </TableCell>
                      <TableCell className="text-end">
                        <DropdownMenu dir={dir}>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`${t("common.actions")}: ${fullName(row)}`}
                            >
                              <Ellipsis className="size-4" aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canDetails ? (
                              <DropdownMenuItem onSelect={() => void handleOpenDetails(row)}>
                                <Eye className="size-4" aria-hidden />
                                {t("users.actions.details")}
                              </DropdownMenuItem>
                            ) : null}
                            {canUpdate ? (
                              <DropdownMenuItem onSelect={() => void handleOpenEdit(row)}>
                                <Pencil className="size-4" aria-hidden />
                                {t("common.edit")}
                              </DropdownMenuItem>
                            ) : null}
                            {canMenuAccess ? (
                              <DropdownMenuItem onSelect={() => setMenuAccessUser(row)}>
                                <ListChecks className="size-4" aria-hidden />
                                {t("users.actions.menuAccess")}
                              </DropdownMenuItem>
                            ) : null}
                            {canDelete && !isSelf ? (
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => setDeleteTarget(row)}
                              >
                                <Trash2 className="size-4" aria-hidden />
                                {t("common.delete")}
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {total > 0 ? (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            disabled={loading}
            onPageChange={setPage}
          />
        ) : null}
      </div>

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={formUser}
        roles={roles}
        rolesFailed={rolesFailed}
        onRetryRoles={reloadRoles}
        onSaved={reload}
      />

      <UserDetailsDialog
        open={detailsUser !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsUser(null);
        }}
        user={detailsUser}
      />

      <UserMenuAccessDialog
        open={menuAccessUser !== null}
        onOpenChange={(open) => {
          if (!open) setMenuAccessUser(null);
        }}
        user={menuAccessUser}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("users.deleteDialog.title")}
        description={t("users.deleteDialog.description", {
          name: deleteTarget ? fullName(deleteTarget) : "",
        })}
        confirmLabel={t("users.deleteDialog.confirm")}
        onConfirm={handleDelete}
      />
    </div>
  );
}
