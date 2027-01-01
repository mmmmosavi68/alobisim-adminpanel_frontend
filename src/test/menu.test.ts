import { describe, expect, it } from "vitest";
import { buildMenuTree, fallbackMenus, removeMenuRoot, simplifyMenuTree } from "@/components/layout/sidebar/menu-tree";
import type { MenuPermissionDto } from "@/types/permissions";

const m = (id: string, title: string, parentId: string | undefined, link: string, pageCode: number, showMenu = true) =>
  ({ id, menuTitle: title, parentId, link, pageCode, showMenu }) as MenuPermissionDto;

const tree = (items: MenuPermissionDto[]) => simplifyMenuTree(removeMenuRoot(buildMenuTree(items)));

describe("sidebar menu", () => {
  it("removes the root wrapper and collapses a lone «فهرست» child into its group", () => {
    // بک‌اند parentId خالی را از JSON حذف می‌کند (undefined، نه null).
    const result = tree([m("r", "منوها", undefined, "No Link", 1), m("b", "برندها", "r", "No Link", 2), m("l", "فهرست", "b", "/brands", 3)]);
    expect(result.map((n) => [n.menuTitle, n.link])).toEqual([["برندها", "/brands"]]);
  });

  it("hides empty groups, hidden actions and unimplemented routes", () => {
    const result = tree([
      m("g", "گروه خالی", undefined, "No Link", 1),
      m("h", "ایجاد", "g", "", 2, false),
      m("x", "ناموجود", undefined, "/does-not-exist", 3),
    ]);
    expect(result).toEqual([]);
  });

  it("shows a link that appears twice only once", () => {
    const result = tree([
      m("g", "تخفیف‌ها و جشنواره‌ها", undefined, "No Link", 1),
      m("a", "تخفیف‌ها", "g", "/promotions", 2),
      m("b", "جشنواره‌ها", "g", "/promotions", 3),
    ]);
    expect(JSON.stringify(result).match(/\/promotions/g)).toHaveLength(1);
  });

  it("only offers self-service pages when permissions are unavailable", () => {
    expect(fallbackMenus.map((f) => f.link)).toEqual(["/sessions"]);
  });
});
