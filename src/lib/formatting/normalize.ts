import { toLatinDigits } from "./digits";

export function normalizeSearchText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return toLatinDigits(String(value))
    .replace(/[يىئ]/g, "ی")
    .replace(/[كڪ]/g, "ک")
    .replace(/[ةە]/g, "ه")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/[\u064B-\u065F\u0670\u0640]|\u200c|\u200d|\u200e|\u200f/g, "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesSearch(
  query: string,
  ...haystacks: Array<string | number | null | undefined>
): boolean {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const hay = haystacks.map(normalizeSearchText).join(" ");
  return q.split(" ").every((token) => hay.includes(token));
}
