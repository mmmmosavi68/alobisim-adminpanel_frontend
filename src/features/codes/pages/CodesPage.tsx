import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { CodesWorkspace } from "../components/codes-items-table";

export function CodesPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("codes.title")}
        description={t("codes.description")}
        crumbs={[{ label: t("codes.title") }]}
      />
      <CodesWorkspace />
    </>
  );
}
