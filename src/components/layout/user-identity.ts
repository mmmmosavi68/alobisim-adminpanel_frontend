import type { MeDto } from "@/types/auth";

export function displayName(user: MeDto): string {
  const full = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  return full || user.userName;
}

export function initialsOf(user: MeDto): string {
  const first = Array.from(user.firstName ?? "")[0];
  const last = Array.from(user.lastName ?? "")[0];
  if (first && last) return `${first}${last}`;
  return Array.from(user.userName).slice(0, 2).join("").toUpperCase();
}
