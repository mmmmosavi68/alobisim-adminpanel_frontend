import { Languages } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n, type Locale } from "@/lib/i18n/i18n-context";

const localeLabels: Record<Locale, string> = {
  fa: "فارسی",
  en: "English",
  ar: "العربية",
};

export function LocaleSwitcher() {
  const { t, locale, setLocale } = useI18n();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={t("common.switchLanguage")}
        title={t("common.switchLanguage")}
        className="inline-flex h-(--density-control) items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Languages className="size-4" aria-hidden />
        <span className="hidden sm:inline">{localeLabels[locale]}</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8}>
        <DropdownMenuLabel>{t("common.switchLanguage")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(val) => {
            if (val === "fa" || val === "en" || val === "ar") setLocale(val);
          }}
        >
          {(Object.keys(localeLabels) as Locale[]).map((item) => (
            <DropdownMenuRadioItem key={item} value={item}>
              {localeLabels[item]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
