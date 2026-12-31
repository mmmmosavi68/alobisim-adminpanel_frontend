import { Palette as PaletteIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/i18n-context";
import { isPalette, PALETTES } from "@/lib/theme/palettes";
import { useTheme } from "@/lib/theme/theme-context";

export function PaletteSwitcher() {
  const { t } = useI18n();
  const { palette, setPalette } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={t("common.palette")}
        title={t("common.palette")}
        className="inline-flex size-(--density-control) items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <PaletteIcon className="size-4" aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={6} className="min-w-44">
        <DropdownMenuLabel>{t("common.palette")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={palette}
          onValueChange={(value) => {
            if (isPalette(value)) setPalette(value);
          }}
        >
          {PALETTES.map((option) => (
            <DropdownMenuRadioItem key={option.id} value={option.id}>
              <span
                aria-hidden
                data-palette-swatch={option.id}
                className="size-3.5 shrink-0 rounded-full ring-1 ring-foreground/20"
              />
              {t(option.labelKey)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
