import { LayoutDashboard, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import { isActivePath } from "./sidebar/menu-tree";
import { QuickSearchDialog } from "./sidebar/quick-search-dialog";
import { SidebarNodes } from "./sidebar/sidebar-nodes";
import { SidebarSearch } from "./sidebar/sidebar-search";
import { ShortcutSections } from "./sidebar/sidebar-shortcuts";
import { useSidebarMenu } from "./sidebar/use-sidebar-menu";

type SidebarNavProps = {
  collapsed?: boolean;
  onNavigate?: () => void;
  badges?: Record<string, number>;
};

function SidebarSkeleton() {
  return (
    <div className="space-y-2 px-3 py-2" aria-busy="true">
      <div className="h-9 animate-pulse rounded-lg bg-muted" />
      <div className="h-9 animate-pulse rounded-lg bg-muted" />
      <div className="h-9 animate-pulse rounded-lg bg-muted" />
      <div className="h-9 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

export function SidebarNav({
  collapsed = false,
  onNavigate,
  badges = {},
}: SidebarNavProps) {
  const { t } = useI18n();
  const menu = useSidebarMenu(onNavigate);
  const { pathname, search, filteredMenus, failed, handleNavigate } = menu;

  if (menu.loading) return <SidebarSkeleton />;

  const hasShortcuts = menu.favoriteMenus.length > 0 || menu.recentMenus.length > 0;
  const dashboardActive = isActivePath(pathname, "/dashboard");

  return (
    <>
      <nav aria-label={t("shell.sidebar.navLabel")} className="flex min-w-0 flex-col gap-1 px-2">
        <Link
          to="/dashboard"
          onClick={handleNavigate}
          title={collapsed ? t("shell.sidebar.dashboard") : undefined}
          aria-current={dashboardActive ? "page" : undefined}
          className={cn(
            "relative flex min-h-(--density-control) min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
            collapsed && "justify-center px-0",
            dashboardActive
              ? "bg-primary/10 font-semibold text-primary before:absolute before:inset-y-1.5 before:start-0 before:w-[3px] before:rounded-full before:bg-primary"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <LayoutDashboard className="size-4 shrink-0" aria-hidden />
          <span className={cn("truncate", collapsed && "sr-only")}>
            {t("shell.sidebar.dashboard")}
          </span>
        </Link>

        {!collapsed ? (
          <SidebarSearch
            value={search}
            onChange={menu.setSearch}
            onOpenQuickSearch={() => {
              menu.setQuickSearchOpen(true);
              menu.setQuickSearch("");
            }}
          />
        ) : null}

        {!collapsed ? (
          <ShortcutSections
            pathname={pathname}
            favoriteMenus={menu.favoriteMenus}
            recentMenus={menu.recentMenus}
            badges={badges}
            onNavigate={handleNavigate}
          />
        ) : null}

        {!collapsed && hasShortcuts ? <div className="my-1 border-b" /> : null}

        {failed ? (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/10 px-2.5 py-2 text-xs text-warning">
            {!collapsed ? <span>{t("shell.sidebar.loadFailed")}</span> : null}
            <button
              type="button"
              onClick={menu.reload}
              title={t("shell.sidebar.retry")}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-warning/20"
            >
              <RefreshCw className="size-3.5" aria-hidden />
              {!collapsed ? <span>{t("shell.sidebar.retry")}</span> : null}
            </button>
          </div>
        ) : null}

        {filteredMenus.length > 0 ? (
          <SidebarNodes nodes={filteredMenus} collapsed={collapsed} badges={badges} menu={menu} />
        ) : !collapsed ? (
          <p className="px-2.5 py-4 text-center text-xs text-muted-foreground">
            {search.trim() ? t("shell.sidebar.noResults") : t("shell.sidebar.empty")}
          </p>
        ) : null}
      </nav>

      {menu.quickSearchOpen ? (
        <QuickSearchDialog
          query={menu.quickSearch}
          results={menu.quickSearchResults}
          badges={badges}
          onQueryChange={menu.setQuickSearch}
          onClose={() => menu.setQuickSearchOpen(false)}
          onNavigate={handleNavigate}
        />
      ) : null}
    </>
  );
}
