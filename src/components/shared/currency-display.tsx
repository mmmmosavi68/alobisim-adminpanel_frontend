import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";

type CurrencyDisplayProps = {
  amount: number;
  className?: string;
};

export function CurrencyDisplay({ amount, className }: CurrencyDisplayProps) {
  const { locale } = useI18n();
  return <span className={className}>{formatCurrency(amount, locale)}</span>;
}
