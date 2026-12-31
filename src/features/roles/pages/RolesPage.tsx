import { Info, KeyRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listRoles } from "@/services/roles.service";
import type { RoleDto } from "@/types/users";

export function RolesPage() {
  const { t, formatNumber } = useI18n();
  const { data, loading, failed, reload } = useRemoteData("roles", listRoles);

  const columns: DataTableColumn<RoleDto>[] = [
    {
      id: "id",
      header: t("roles.columns.id"),
      cell: (row) => <span className="tabular-nums">{formatNumber(row.id)}</span>,
      sortValue: (row) => row.id,
      className: "w-24",
    },
    {
      id: "nameFa",
      header: t("roles.columns.nameFa"),
      cell: (row) => <span className="font-medium">{row.nameFa}</span>,
      sortValue: (row) => row.nameFa,
    },
    {
      id: "nameEn",
      header: t("roles.columns.nameEn"),
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs text-muted-foreground">
          {row.nameEn}
        </span>
      ),
      sortValue: (row) => row.nameEn,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("roles.title")}
        description={t("roles.description")}
        crumbs={[{ label: t("roles.title") }]}
      />

      <div className="flex items-center gap-2 rounded-xl border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0 text-info" aria-hidden />
        <span>{t("roles.readonlyNotice")}</span>
      </div>

      <DataTable
        columns={columns}
        rows={data}
        getRowId={(r) => r.id}
        caption={t("roles.title")}
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.nameFa, r.nameEn, r.id]}
        empty={{
          icon: <KeyRound className="size-5" aria-hidden />,
          title: t("roles.empty.title"),
          description: t("roles.empty.description"),
        }}
      />
    </div>
  );
}
