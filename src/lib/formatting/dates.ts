export function parseApiDate(value: string): Date {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

export type FormatLocale = "fa" | "en" | "ar";

export function formatDateTime(
  value: string | Date | null | undefined,
  locale: FormatLocale = "fa",
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const isRtl = locale === "fa" || locale === "ar";
  const dateLocale =
    locale === "fa" ? "fa-IR-u-ca-persian" : locale === "ar" ? "ar-SA" : "en-US";
  const timeLocale = locale === "fa" ? "fa-IR" : locale === "ar" ? "ar-SA" : "en-US";

  const formattedDate = new Intl.DateTimeFormat(dateLocale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

  const formattedTime = new Intl.DateTimeFormat(timeLocale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: isRtl ? "h23" : "h12",
  }).format(date);

  return `${formattedTime} - ${formattedDate}`;
}

export function formatDateOnly(
  value: string | Date | null | undefined,
  locale: FormatLocale = "fa",
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const dateLocale =
    locale === "fa" ? "fa-IR-u-ca-persian" : locale === "ar" ? "ar-SA" : "en-US";

  return new Intl.DateTimeFormat(dateLocale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatRelativeTime(
  value: string | Date | null | undefined,
  locale: FormatLocale = "fa",
  now: Date = new Date(),
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseApiDate(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const diffSeconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const absSeconds = Math.abs(diffSeconds);
  const rtfLocale = locale === "fa" ? "fa-IR" : locale === "ar" ? "ar-SA" : "en-US";
  const rtf = new Intl.RelativeTimeFormat(rtfLocale, {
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
  locale: FormatLocale = "fa",
  unitFa = "تومان",
  unitEn = "IRT",
  unitAr = "تومان",
): string {
  const intlLocale = locale === "fa" ? "fa-IR" : locale === "ar" ? "ar-SA" : "en-US";
  const num = new Intl.NumberFormat(intlLocale).format(amount);
  if (locale === "fa") return `${num} ${unitFa}`;
  if (locale === "ar") return `${num} ${unitAr}`;
  return `${num} ${unitEn}`;
}
