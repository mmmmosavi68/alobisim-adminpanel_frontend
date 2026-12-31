import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { UsersTable } from "../components/users-table";

export function UsersPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("users.title")}
        description={t("users.description")}
        crumbs={[{ label: t("users.title") }]}
      />
      <UsersTable />
    </>
  );
}
