import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { GroupsTable } from "../components/groups-table";

export function GroupsPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("groups.title")}
        description={t("groups.description")}
        crumbs={[{ label: t("groups.title") }]}
      />
      <GroupsTable />
    </>
  );
}
