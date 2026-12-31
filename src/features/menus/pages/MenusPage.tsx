import { PageHeader } from "@/components/layout/page-header";
import { useI18n } from "@/lib/i18n/i18n-context";
import { MenusTree } from "../components/menus-tree";

export function MenusPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader
        title={t("menus.title")}
        description={t("menus.description")}
        crumbs={[{ label: t("menus.title") }]}
      />
      <MenusTree />
    </>
  );
}
