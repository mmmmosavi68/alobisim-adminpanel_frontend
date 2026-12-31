import { useState, type ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { PermissionProvider } from "@/features/permissions/permission-provider";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import { AppHeader } from "./app-header";
import { Brand } from "./brand";
import { SidebarNav } from "./sidebar-nav";
import { SidebarProfile } from "./sidebar-profile";

export function DashboardShell({ children }: { children: ReactNode }) {
  const { t, dir, formatNumber } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const year = formatNumber(new Date().getFullYear(), { useGrouping: false });

  return (
    <PermissionProvider>
      <div className="min-h-dvh bg-background">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2 focus:shadow-lg"
        >
          {t("common.skipToContent")}
        </a>

        <AppHeader
          dir={dir}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
          onOpenMobile={() => setMobileOpen(true)}
        />

        {/* Desktop persistent collapsible sidebar */}
        <aside
          id="desktop-sidebar"
          className={cn(
            "fixed inset-y-0 start-0 z-40 hidden flex-col overflow-hidden border-e bg-card transition-[width] duration-200 ease-out md:flex",
            collapsed ? "w-(--sidebar-w-collapsed)" : "w-(--sidebar-w)",
          )}
        >
          <div
            className={cn(
              "flex h-(--header-h) shrink-0 items-center border-b px-3",
              collapsed && "justify-center px-0",
            )}
          >
            <Brand compact={collapsed} />
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain py-3">
            <SidebarNav collapsed={collapsed} />
          </div>
          <div className="shrink-0 border-t p-2.5">
            <SidebarProfile collapsed={collapsed} />
          </div>
        </aside>

        {/* Mobile navigation drawer */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            id="mobile-sidebar"
            side={dir === "rtl" ? "right" : "left"}
            className="w-80! max-w-[88vw]! gap-0 bg-card p-0 sm:max-w-[88vw]!"
          >
            <SheetTitle className="sr-only">{t("common.menuTitle")}</SheetTitle>
            <SheetDescription className="sr-only">{t("common.menuDescription")}</SheetDescription>

            <div className="flex h-(--header-h) shrink-0 items-center border-b px-4 ltr:pe-14 rtl:ps-14">
              <Brand />
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain py-3">
              <SidebarNav onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="shrink-0 border-t p-3">
              <SidebarProfile onNavigate={() => setMobileOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>

        {/* Main Content */}
        <main
          id="main-content"
          className={cn(
            "flex min-h-dvh min-w-0 flex-col px-(--density-page-x) pt-[calc(var(--header-h)+var(--density-page-y))] transition-[padding] duration-200 ease-out",
            collapsed
              ? "md:ps-[calc(var(--sidebar-w-collapsed)+var(--density-page-x))]"
              : "md:ps-[calc(var(--sidebar-w)+var(--density-page-x))]",
          )}
        >
          <div className="mx-auto w-full max-w-[1600px] flex-1 pb-(--density-page-y) animate-page-in">
            {children}
          </div>
          <footer className="border-t py-4 text-xs text-muted-foreground">
            {t("shell.footer.rights", {
              year,
              name: t("common.appName"),
            })}
          </footer>
        </main>
      </div>
    </PermissionProvider>
  );
}
