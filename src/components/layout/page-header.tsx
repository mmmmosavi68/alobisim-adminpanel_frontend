import { ChevronRight, Home } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/lib/i18n/i18n-context";

export type Crumb = {
  label: string;
  href?: string;
};

type PageHeaderProps = {
  title: string;
  description?: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
};

export function PageHeader({
  title,
  description,
  crumbs = [],
  actions,
}: PageHeaderProps) {
  const { t } = useI18n();

  return (
    <header className="pb-4">
      <nav aria-label={t("common.breadcrumb")} className="mb-2">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          <li>
            <Link
              to="/dashboard"
              className="flex items-center transition-colors hover:text-foreground"
            >
              <Home className="size-3.5" aria-hidden />
              <span className="sr-only">{t("common.home")}</span>
            </Link>
          </li>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <li key={crumb.label} className="flex items-center gap-1.5">
                <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden />
                {crumb.href && !isLast ? (
                  <Link to={crumb.href} className="transition-colors hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={isLast ? "font-medium text-foreground" : undefined}
                  >
                    {crumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description ? (
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
