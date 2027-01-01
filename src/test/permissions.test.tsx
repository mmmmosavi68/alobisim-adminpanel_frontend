import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { MenuPermissionDto } from "@/types/permissions";

const state = vi.hoisted(() => ({ items: [] as unknown[], loading: false, failed: false }));
vi.mock("@/features/permissions/permission-provider", () => ({
  usePermissionContext: () => ({ ...state, reload: () => {} }),
}));
vi.mock("@/features/errors/pages/ForbiddenPage", () => ({ ForbiddenPage: () => <p>FORBIDDEN</p> }));
vi.mock("@/components/shared/data-states", () => ({ ErrorState: () => <p>PERMISSION-ERROR</p> }));

import { PermissionRoute } from "@/app/guards/PermissionRoute";
import { hasAny, hasPermission } from "@/features/permissions/access";

const grant = (controller: string, action: string) => ({ id: `${controller}.${action}`, controllerName: controller, actionName: action }) as MenuPermissionDto;

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <PermissionRoute anyOf={[{ controller: "AdminBrands", action: "Get" }]}>
        <p>SECRET</p>
      </PermissionRoute>
    </MemoryRouter>,
  );

beforeEach(() => Object.assign(state, { items: [], loading: false, failed: false }));

describe("permission matching", () => {
  it("requires both controller and action, case-insensitively", () => {
    const items = [grant("AdminBrands", "Get")];
    expect(hasPermission(items, "adminbrands", "get")).toBe(true);
    expect(hasPermission(items, "AdminBrands", "Delete")).toBe(false);
    expect(hasPermission(items, "AdminProducts", "Get")).toBe(false);
    expect(hasAny(items, [{ controller: "X", action: "Y" }, { controller: "AdminBrands", action: "Get" }])).toBe(true);
    expect(hasAny([], [{ controller: "AdminBrands", action: "Get" }])).toBe(false);
  });
});

describe("PermissionRoute", () => {
  it("blocks without the permission", () => {
    expect(render()).toContain("FORBIDDEN");
    expect(render()).not.toContain("SECRET");
  });
  it("renders with the permission", () => {
    state.items = [grant("AdminBrands", "Get")];
    expect(render()).toContain("SECRET");
  });
  it("fails closed when permissions cannot be loaded", () => {
    state.failed = true;
    expect(render()).toContain("PERMISSION-ERROR");
    expect(render()).not.toContain("SECRET");
  });
  it("does not render content while loading", () => {
    state.loading = true;
    state.items = [grant("AdminBrands", "Get")];
    expect(render()).not.toContain("SECRET");
  });
});
