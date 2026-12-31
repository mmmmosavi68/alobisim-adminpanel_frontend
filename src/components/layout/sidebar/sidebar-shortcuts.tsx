import { Clock, Star } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import { MenuBadge } from "./menu-badge";
import { MenuIcon } from "./menu-icons";
import { isActivePath, type MenuNode } from "./menu-tree";
import { MAX_FAVORITES } from "./sidebar-storage";

function SectionTitle({ icon, title, count }: { icon: ReactNode; title: string; count?: ReactNode }) {
  return (
    <div className="flex h-7 items-center gap-2 px-2">
      {icon}
      <span className="min-w-0 flex-1 truncate text-xs font-semibold">{title}</span>
      {count !== undefined ? <span className="text-[10px] tabular-nums opacity-70">{count}</span> : null}
    </div>
  );
}

function ShortcutLink({
  node,
  pathname,
  badge,
  onNavigate,
}: {
  node: MenuNode;
  pathname: string;
  badge?: number;
  onNavigate: () => void;
}) {
  return (
    <Link
      to={node.link!}
      onClick={onNavigate}
      className={cn(
        "flex min-h-(--density-control) min-w-0 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
        "text-muted-foreground hover:bg-accent hover:text-foreground",
        isActivePath(pathname, node.link) && "bg-accent font-medium text-foreground",
      )}
    >
      <MenuIcon name={node.icon} className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-start">{node.menuTitle}</span>
      <MenuBadge count={badge} />
    </Link>
  );
}

type ShortcutSectionsProps = {
  pathname: string;
  favoriteMenus: MenuNode[];
  recentMenus: MenuNode[];
  badges: Record<string, number>;
  onNavigate: () => void;
};

export function ShortcutSections({
  pathname,
  favoriteMenus,
  recentMenus,
  badges,
  onNavigate,
}: ShortcutSectionsProps) {
  const { t, formatNumber } = useI18n();

  return (
    <>
      {favoriteMenus.length > 0 ? (
        <section className="mb-2 min-w-0 rounded-md border border-warning/25 bg-warning/[0.06] p-1.5">
          <SectionTitle
            icon={<Star className="size-3.5 text-warning" aria-hidden />}
            title={t("shell.sidebar.favorites")}
            count={`${formatNumber(favoriteMenus.length)}/${formatNumber(MAX_FAVORITES)}`}
          />
          <div className="space-y-0.5">
            {favoriteMenus.map((node) => (
              <ShortcutLink
                key={node.id}
                node={node}
                pathname={pathname}
                badge={badges[node.id]}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </section>
      ) : null}

      {recentMenus.length > 0 ? (
        <section className="mb-2 min-w-0 rounded-md border border-info/25 bg-info/[0.06] p-1.5">
          <SectionTitle
            icon={<Clock className="size-3.5 text-info" aria-hidden />}
            title={t("shell.sidebar.recent")}
            count={formatNumber(recentMenus.length)}
          />
          <div className="space-y-0.5">
            {recentMenus.map((node) => (
              <ShortcutLink
                key={node.id}
                node={node}
                pathname={pathname}
                badge={badges[node.id]}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
