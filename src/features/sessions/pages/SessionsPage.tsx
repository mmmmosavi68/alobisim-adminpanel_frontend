import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { SessionsList } from "../components/sessions-list";

export function SessionsPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("sessions.title")}
        description={t("sessions.description")}
        crumbs={[{ label: t("sessions.title") }]}
      />
      <SessionsList />
    </>
  );
}
