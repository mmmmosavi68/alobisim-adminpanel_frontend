import { Link } from "react-router-dom";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";

type BrandProps = {
  compact?: boolean;
  className?: string;
};

export function Brand({ compact = false, className }: BrandProps) {
  const { t } = useI18n();

  return (
    <Link
      to="/dashboard"
      className={cn(
        "flex min-w-0 items-center gap-2.5 rounded-lg font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
      aria-label={t("common.appName")}
    >
      <img
        src="/logo.svg"
        width={36}
        height={36}
        alt={t("common.logoAlt")}
        className="size-9 shrink-0 rounded-lg object-contain"
      />
      <span className={cn("truncate text-base tracking-tight", compact && "sr-only")}>
        {t("common.appName")}
      </span>
    </Link>
  );
}
