import { List, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/shared/data-states";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { LoadingState } from "@/components/shared/loading-state";
import { SearchInput } from "@/components/shared/search-input";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/features/permissions/use-permission";
import { ApiError, ApiStatus } from "@/lib/api/errors";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import type { CodeDto } from "@/types/codes";
import { useCodesPage } from "../hooks/use-codes-page";
import { CodeFormSheet } from "./code-form-sheet";

export function CodesWorkspace() {
  const { t, formatNumber } = useI18n();
  const codesPage = useCodesPage();
  const [groupSearch, setGroupSearch] = useState("");

  const canCreate = usePermission("Codes", "Create").allowed;
  const canUpdate = usePermission("Codes", "Update").allowed;
  const canDelete = usePermission("Codes", "Delete").allowed;

  const isForbidden =
    codesPage.error instanceof ApiError && codesPage.error.status === ApiStatus.Forbidden;

  const filteredGroups = useMemo(
    () =>
      codesPage.groups.filter((g) =>
        matchesSearch(groupSearch, g.title, g.primaryCode),
      ),
    [codesPage.groups, groupSearch],
  );

  if (isForbidden) {
    return (
      <EmptyState
        icon={<ShieldAlert className="size-5 text-destructive" aria-hidden />}
        title={t("common.forbiddenTitle")}
        description={t("common.forbiddenDescription")}
      />
    );
  }

  if (codesPage.loading && codesPage.groups.length === 0) {
    return (
      <div className="rounded-xl border bg-card">
        <LoadingState rows={6} />
      </div>
    );
  }

  if (codesPage.failed) {
    return (
      <ErrorState
        title={t("common.loadFailed")}
        description={t("common.loadFailedDescription")}
        onRetry={codesPage.reload}
      />
    );
  }

  const columns: DataTableColumn<CodeDto>[] = [
    {
      id: "title",
      header: t("codes.columns.title"),
      cell: (row) => (
        <div>
          <p className="font-medium">{row.title}</p>
          {row.additionalInformation ? (
            <p className="max-w-xs truncate text-xs text-muted-foreground">
              {row.additionalInformation}
            </p>
          ) : null}
        </div>
      ),
      sortValue: (row) => row.title,
    },
    {
      id: "subCode",
      header: t("codes.columns.subCode"),
      cell: (row) => (
        <span className="tabular-nums font-mono text-xs">
          {row.subCode != null ? formatNumber(row.subCode, { useGrouping: false }) : "—"}
        </span>
      ),
      sortValue: (row) => row.subCode ?? 0,
    },
    {
      id: "standardCode",
      header: t("codes.columns.standardCode"),
      cell: (row) => (
        <span className="tabular-nums font-mono text-xs text-muted-foreground">
          {row.standardCode != null ? formatNumber(row.standardCode, { useGrouping: false }) : "—"}
        </span>
      ),
      sortValue: (row) => row.standardCode ?? 0,
      hideOnMobile: true,
    },
    {
      id: "isActive",
      header: t("codes.columns.status"),
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
  ];

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Groups sidebar list */}
        <section className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b p-3">
            <h2 className="text-sm font-semibold">{t("codes.groupsTitle")}</h2>
            {canCreate && codesPage.root ? (
              <Button type="button" size="xs" onClick={codesPage.createGroup}>
                <Plus className="size-3.5" aria-hidden />
                {t("codes.createGroup")}
              </Button>
            ) : null}
          </div>

          <div className="border-b p-2.5">
            <SearchInput
              value={groupSearch}
              onChange={setGroupSearch}
              placeholder={t("codes.searchPlaceholder")}
            />
          </div>

          <div className="max-h-[540px] flex-1 overflow-y-auto divide-y">
            {filteredGroups.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={<List className="size-5" aria-hidden />}
                  title={t("codes.emptyGroups.title")}
                  description={t("codes.emptyGroups.description")}
                />
              </div>
            ) : (
              filteredGroups.map((group) => {
                const selected = codesPage.selectedGroup?.id === group.id;
                return (
                  <div
                    key={group.id}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2.5 transition-colors",
                      selected ? "bg-primary/10" : "hover:bg-muted/50",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => codesPage.selectGroup(group.id)}
                      className="min-w-0 flex-1 text-start"
                    >
                      <p className={cn("truncate text-sm font-medium", selected && "text-primary")}>
                        {group.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge variant="outline" className="text-[11px] tabular-nums">
                          {formatNumber(group.primaryCode ?? 0, { useGrouping: false })}
                        </Badge>
                        {!group.isActive ? <StatusBadge active={false} /> : null}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      {canUpdate ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => codesPage.edit(group)}
                          aria-label={t("common.edit")}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => codesPage.setDeleteTarget(group)}
                          aria-label={t("common.delete")}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Group items table */}
        <section className="lg:col-span-8">
          <DataTable
            columns={columns}
            rows={codesPage.items}
            getRowId={(r) => r.id}
            caption={codesPage.selectedGroup?.title ?? t("codes.itemsTitle")}
            searchText={(r) => [r.title, r.subCode, r.standardCode, r.additionalInformation]}
            searchPlaceholder={t("codes.searchPlaceholder")}
            empty={{
              icon: <List className="size-5" aria-hidden />,
              title: t("codes.emptyItems.title"),
              description: t("codes.emptyItems.description"),
            }}
            toolbar={
              canCreate && codesPage.selectedGroup ? (
                <Button type="button" onClick={codesPage.createItem}>
                  <Plus className="size-4" aria-hidden />
                  {t("codes.createItem")}
                </Button>
              ) : null
            }
            actions={
              canUpdate || canDelete
                ? (row) => (
                    <div className="inline-flex items-center gap-1">
                      {canUpdate ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => codesPage.edit(row)}
                          aria-label={t("common.edit")}
                        >
                          <Pencil className="size-3.5" aria-hidden />
                        </Button>
                      ) : null}
                      {canDelete ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => codesPage.setDeleteTarget(row)}
                          aria-label={t("common.delete")}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </Button>
                      ) : null}
                    </div>
                  )
                : undefined
            }
          />
        </section>
      </div>

      {codesPage.root ? (
        <CodeFormSheet
          open={codesPage.formOpen}
          onOpenChange={codesPage.setFormOpen}
          code={codesPage.editingCode}
          rootId={codesPage.root.id}
          groups={codesPage.groups}
          defaultParentId={codesPage.defaultParentId}
          onSaved={codesPage.reload}
        />
      ) : null}

      <ConfirmDialog
        open={codesPage.deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) codesPage.setDeleteTarget(null);
        }}
        title={t("codes.deleteDialog.title")}
        description={t("codes.deleteDialog.description", {
          name: codesPage.deleteTarget?.title ?? "",
        })}
        confirmLabel={t("codes.deleteDialog.confirm")}
        onConfirm={codesPage.confirmDelete}
      />
    </>
  );
}
