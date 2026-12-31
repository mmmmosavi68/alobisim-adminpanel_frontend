import {
  Activity,
  ArrowUpRight,
  FileSearch,
  KeyRound,
  Laptop,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { usePermission } from "@/features/permissions/use-permission";
import { useRemoteData } from "@/hooks/use-remote-data";
import { formatRelativeTime } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import { listSessions } from "@/services/auth.service";
import { listRoles } from "@/services/roles.service";
import { SessionsChart } from "./sessions-chart";

type StatTone = "primary" | "success" | "info";

const toneClasses: Record<StatTone, string> = {
  primary: "bg-primary/12 text-primary",
  success: "bg-success/12 text-success",
  info: "bg-info/12 text-info",
};

function StatCard({
  label,
  hint,
  value,
  icon: Icon,
  tone,
  delay,
}: {
  label: string;
  hint: string;
  value?: number;
  icon: LucideIcon;
  tone: StatTone;
  delay: number;
}) {
  const { formatNumber } = useI18n();
  return (
    <article
      className="surface surface-hover animate-fade-up p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight">
            {value === undefined ? <Skeleton className="h-9 w-16" /> : formatNumber(value)}
          </p>
        </div>
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", toneClasses[tone])}>
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
    </article>
  );
}

function guessDeviceIcon(userAgent?: string | null): LucideIcon {
  const ua = (userAgent ?? "").toLowerCase();
  if (/iphone|android|mobile/.test(ua)) return Smartphone;
  return Laptop;
}

export function DashboardOverview() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const permissions = usePermissionContext();

  const sessions = useRemoteData("dashboard-sessions", listSessions);
  const roles = useRemoteData("dashboard-roles", listRoles);

  const canUsers = usePermission("Users", "Get").allowed;
  const canGroups = usePermission("Groups", "Get").allowed;
  const canAudit = usePermission("AuditLogs", "Search").allowed;

  const failed = sessions.failed || roles.failed || permissions.failed;
  const latest = (sessions.data ?? []).slice(0, 5);
  const now = new Date();

  const name = user
    ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.userName
    : "";

  return (
    <div className="space-y-6">
      {/* Hero banner */}
      <section className="relative overflow-hidden rounded-2xl border bg-linear-to-br from-primary/15 via-primary/5 to-transparent p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            {name ? t("dashboard.greetingNamed", { name }) : t("dashboard.greeting")}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            {t("dashboard.subtitle")}
          </p>
          {failed ? (
            <Badge variant="warning" className="mt-3">
              {t("dashboard.statusPartial")}
            </Badge>
          ) : (
            <Badge variant="success" className="mt-3">
              <span className="size-1.5 rounded-full bg-current" aria-hidden />
              {t("dashboard.statusLive")}
            </Badge>
          )}
        </div>
      </section>

      {/* Stat cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label={t("dashboard.title")}>
        <StatCard
          label={t("dashboard.cards.sessions")}
          hint={t("dashboard.cards.sessionsHint")}
          value={sessions.loading ? undefined : sessions.data?.length}
          icon={MonitorSmartphone}
          tone="primary"
          delay={0}
        />
        <StatCard
          label={t("dashboard.cards.roles")}
          hint={t("dashboard.cards.rolesHint")}
          value={roles.loading ? undefined : roles.data?.length}
          icon={KeyRound}
          tone="success"
          delay={50}
        />
        <StatCard
          label={t("dashboard.cards.menus")}
          hint={t("dashboard.cards.menusHint")}
          value={permissions.loading ? undefined : permissions.items.length}
          icon={ShieldCheck}
          tone="info"
          delay={100}
        />
        <StatCard
          label={t("dashboard.cards.current")}
          hint={t("dashboard.cards.currentHint")}
          value={sessions.loading ? undefined : sessions.data?.filter((s) => s.isCurrent).length}
          icon={Activity}
          tone="primary"
          delay={150}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-5">
        {/* Chart */}
        <section
          className="surface animate-fade-up p-5 xl:col-span-3"
          style={{ animationDelay: "180ms" }}
        >
          <h2 className="text-base font-semibold">{t("dashboard.chart.title")}</h2>
          <p className="mb-5 mt-0.5 text-sm text-muted-foreground">
            {t("dashboard.chart.description")}
          </p>
          {sessions.loading ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <SessionsChart createdDates={(sessions.data ?? []).map((s) => s.createdDate)} />
          )}
        </section>

        {/* Latest sessions */}
        <section
          className="surface animate-fade-up p-5 xl:col-span-2"
          style={{ animationDelay: "220ms" }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">{t("dashboard.recentSessions.title")}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {t("dashboard.recentSessions.description")}
              </p>
            </div>
            <Link
              to="/sessions"
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:bg-primary/10"
            >
              {t("dashboard.recentSessions.viewAll")}
              <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
            </Link>
          </div>

          <ul className="mt-4 divide-y">
            {sessions.loading
              ? Array.from({ length: 4 }, (_, index) => (
                  <li key={index} className="flex items-center gap-3 py-3">
                    <Skeleton className="size-9 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-1/2" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </li>
                ))
              : latest.map((session) => {
                  const Icon = guessDeviceIcon(session.userAgent);
                  return (
                    <li key={session.id} className="flex items-center gap-3 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium" dir="ltr">
                          {session.deviceName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatRelativeTime(session.lastUsedAt ?? session.createdDate, locale, now)}
                        </p>
                      </div>
                      {session.isCurrent ? (
                        <Badge variant="success">{t("dashboard.recentSessions.current")}</Badge>
                      ) : null}
                    </li>
                  );
                })}
            {!sessions.loading && latest.length === 0 ? (
              <li className="py-8 text-center text-sm text-muted-foreground">
                {t("dashboard.recentSessions.empty")}
              </li>
            ) : null}
          </ul>
        </section>
      </div>

      {/* Quick links */}
      <section aria-label={t("dashboard.quickLinks.title")} className="flex flex-wrap gap-3">
        {canUsers ? (
          <Link
            to="/users"
            className="surface surface-hover inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium"
          >
            <Users className="size-4 text-primary" aria-hidden />
            {t("dashboard.quickLinks.users")}
          </Link>
        ) : null}
        {canGroups ? (
          <Link
            to="/groups"
            className="surface surface-hover inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium"
          >
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            {t("dashboard.quickLinks.groups")}
          </Link>
        ) : null}
        {canAudit ? (
          <Link
            to="/audit-logs"
            className="surface surface-hover inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium"
          >
            <FileSearch className="size-4 text-primary" aria-hidden />
            {t("dashboard.quickLinks.auditLogs")}
          </Link>
        ) : null}
        <Link
          to="/sessions"
          className="surface surface-hover inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium"
        >
          <MonitorSmartphone className="size-4 text-primary" aria-hidden />
          {t("dashboard.quickLinks.sessions")}
        </Link>
        <Link
          to="/roles"
          className="surface surface-hover inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium"
        >
          <KeyRound className="size-4 text-primary" aria-hidden />
          {t("roles.title")}
        </Link>
        <Link
          to="/api-test"
          className="surface surface-hover inline-flex min-h-11 items-center gap-2 px-4 text-sm font-medium"
        >
          <Stethoscope className="size-4 text-primary" aria-hidden />
          {t("dashboard.quickLinks.diagnostics")}
        </Link>
      </section>

      <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        {t("dashboard.apiNotice")}
      </p>
    </div>
  );
}
