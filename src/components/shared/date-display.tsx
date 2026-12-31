import { formatDateOnly, formatDateTime, formatRelativeTime } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";

type DateDisplayProps = {
  value: string | Date | null | undefined;
  mode?: "datetime" | "date" | "relative";
  className?: string;
};

export function DateDisplay({ value, mode = "datetime", className }: DateDisplayProps) {
  const { locale } = useI18n();
  const text =
    mode === "date"
      ? formatDateOnly(value, locale)
      : mode === "relative"
        ? formatRelativeTime(value, locale)
        : formatDateTime(value, locale);

  return (
    <span dir="ltr" className={className}>
      {text}
    </span>
  );
}
