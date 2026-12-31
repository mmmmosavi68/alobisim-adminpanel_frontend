import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { DashboardOverview } from "../components/dashboard-overview";

export function DashboardPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        crumbs={[{ label: t("dashboard.title") }]}
      />
      <DashboardOverview />
    </>
  );
}
