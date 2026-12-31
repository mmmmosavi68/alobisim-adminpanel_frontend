import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { AuditLogsTable } from "../components/audit-logs-table";

export function AuditLogsPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("auditLogs.title")}
        description={t("auditLogs.description")}
        crumbs={[{ label: t("auditLogs.title") }]}
      />
      <AuditLogsTable />
    </>
  );
}
