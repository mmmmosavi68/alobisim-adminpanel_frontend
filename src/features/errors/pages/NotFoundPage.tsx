import { FileQuestion } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/i18n-context";

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
        <FileQuestion className="size-7" aria-hidden />
      </span>
      <h1 className="text-xl font-bold">{t("errors.notFound.title")}</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        {t("errors.notFound.description")}
      </p>
      <Button asChild className="mt-2">
        <Link to="/dashboard">{t("errors.notFound.backHome")}</Link>
      </Button>
    </div>
  );
}
