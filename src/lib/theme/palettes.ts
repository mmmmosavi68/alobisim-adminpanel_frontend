export interface PaletteDefinition {
  id: string;
  labelKey: `common.palettes.${string}`;
}

export const DEFAULT_PALETTE = "indigo";
export const PALETTE_STORAGE_KEY = "palette";
export const THEME_STORAGE_KEY = "theme";

export const PALETTES: readonly PaletteDefinition[] = [
  { id: "neutral", labelKey: "common.palettes.neutral" },
  { id: "slate", labelKey: "common.palettes.slate" },
  { id: "blue", labelKey: "common.palettes.blue" },
  { id: "indigo", labelKey: "common.palettes.indigo" },
  { id: "violet", labelKey: "common.palettes.violet" },
  { id: "rose", labelKey: "common.palettes.rose" },
  { id: "amber", labelKey: "common.palettes.amber" },
  { id: "emerald", labelKey: "common.palettes.emerald" },
  { id: "teal", labelKey: "common.palettes.teal" },
  { id: "cyan", labelKey: "common.palettes.cyan" },
] as const;

export const PALETTE_IDS: readonly string[] = PALETTES.map((p) => p.id);

export function isPalette(value: unknown): value is string {
  return typeof value === "string" && PALETTE_IDS.includes(value);
}

export function parsePalette(value: unknown): string {
  return isPalette(value) ? value : DEFAULT_PALETTE;
}
