import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";

type StatusBadgeProps = {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
  className?: string;
};

export function StatusBadge({
  active,
  activeLabel,
  inactiveLabel,
  className,
}: StatusBadgeProps) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        active ? "bg-success/12 text-success" : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {active ? (activeLabel ?? t("common.status.active")) : (inactiveLabel ?? t("common.status.inactive"))}
    </span>
  );
}
