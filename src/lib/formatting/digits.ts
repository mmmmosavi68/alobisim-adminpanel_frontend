const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_INDIC = "۰۱۲۳۴۵۶۷۸۹";

export function toLatinDigits(value: string): string {
  return value
    .replace(/[٠-٩۰-۹]/g, (ch) => {
      const a = ARABIC_INDIC.indexOf(ch);
      return String(a >= 0 ? a : PERSIAN_INDIC.indexOf(ch));
    });
}

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => PERSIAN_INDIC[Number(d)] ?? d);
}

export function normalizeMobile(value: string): string {
  let mobile = toLatinDigits(value).trim().replace(/[\s\-().]/g, "");
  if (mobile.startsWith("+98")) mobile = `0${mobile.slice(3)}`;
  else if (mobile.startsWith("0098")) mobile = `0${mobile.slice(4)}`;
  else if (mobile.startsWith("98") && mobile.length === 12) mobile = `0${mobile.slice(2)}`;
  else if (mobile.startsWith("9") && mobile.length === 10) mobile = `0${mobile}`;
  return mobile;
}

export function maskMobile(mobile: string): string {
  const normalized = normalizeMobile(mobile);
  if (normalized.length < 7) return normalized;
  return `${normalized.slice(0, 4)}•••${normalized.slice(-4)}`;
}

export function isValidIranianNationalCode(raw: string): boolean {
  const code = toLatinDigits(raw).trim();
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  const check = Number(code[9]);
  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(code[i]) * (10 - i);
  }
  const rem = sum % 11;
  return rem < 2 ? check === rem : check === 11 - rem;
}
