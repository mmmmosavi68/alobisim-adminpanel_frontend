export function parseApiDate(value: string): Date {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

export function formatDateTime(
  value: string | Date | null | undefined,
  locale: "fa" | "en" = "fa",
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const isPersian = locale === "fa";
  const dateLocale = isPersian ? "fa-IR-u-ca-persian" : "en-US";
  const timeLocale = isPersian ? "fa-IR" : "en-US";

  const formattedDate = new Intl.DateTimeFormat(dateLocale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

  const formattedTime = new Intl.DateTimeFormat(timeLocale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: isPersian ? "h23" : "h12",
  }).format(date);

  return `${formattedTime} - ${formattedDate}`;
}

export function formatDateOnly(
  value: string | Date | null | undefined,
  locale: "fa" | "en" = "fa",
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(
    locale === "fa" ? "fa-IR-u-ca-persian" : "en-US",
    { year: "numeric", month: "2-digit", day: "2-digit" },
  ).format(date);
}

export function formatRelativeTime(
  value: string | Date | null | undefined,
  locale: "fa" | "en" = "fa",
  now: Date = new Date(),
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(locale === "fa" ? "fa-IR" : "en-US", {
    numeric: "auto",
  });

  if (absSeconds < 60) return rtf.format(diffSeconds, "second");
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, "minute");
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) return rtf.format(diffDays, "day");
  const diffMonths = Math.round(diffDays / 30);
  return rtf.format(diffMonths, "month");
}

export function formatCurrency(
  amount: number,
  locale: "fa" | "en" = "fa",
  unitFa = "تومان",
  unitEn = "IRT",
): string {
  const num = new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(amount);
  return locale === "fa" ? `${num} ${unitFa}` : `${num} ${unitEn}`;
}
