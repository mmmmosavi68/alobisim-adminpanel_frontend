import { LogOut, Monitor, Smartphone, Tablet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState } from "@/components/shared/data-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRemoteData } from "@/hooks/use-remote-data";
import { formatDateTime, formatRelativeTime } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listSessions, logoutAll, revokeSession } from "@/services/auth.service";
import type { SessionDto } from "@/types/auth";

function guessDeviceType(userAgent?: string | null): "mobile" | "tablet" | "desktop" {
  const ua = (userAgent ?? "").toLowerCase();
  if (/ipad|tablet/.test(ua)) return "tablet";
  if (/iphone|android|mobile/.test(ua)) return "mobile";
  return "desktop";
}

const deviceIcons = {
  desktop: Monitor,
  mobile: Smartphone,
  tablet: Tablet,
} as const;

export function SessionsList() {
  const { t, locale } = useI18n();
  const { data, failed, reload } = useRemoteData("sessions", listSessions);
  const [now] = useState(() => new Date());

  const [target, setTarget] = useState<SessionDto | null>(null);
  const [othersOpen, setOthersOpen] = useState(false);

  const hasOthers = data?.some((session) => !session.isCurrent) ?? false;

  async function confirmRevoke() {
    if (!target) return;
    await revokeSession(target.id);
    toast.success(t("sessions.toast.revoked"));
    setTarget(null);
    reload();
  }

  async function confirmRevokeOthers() {
    await logoutAll();
    toast.success(t("sessions.toast.revokedOthers"));
    reload();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button
          variant="outline"
          disabled={!hasOthers}
          onClick={() => setOthersOpen(true)}
        >
          <LogOut className="size-4 rtl:-scale-x-100" aria-hidden />
          {t("sessions.revokeOthers")}
        </Button>
      </div>

      {failed ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={t("common.loadFailedDescription")}
          onRetry={reload}
        />
      ) : data && data.length === 0 ? (
        <EmptyState
          icon={<Monitor className="size-5" aria-hidden />}
          title={t("sessions.empty.title")}
          description={t("sessions.empty.description")}
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {!data
            ? Array.from({ length: 3 }, (_, index) => (
                <li key={index} className="rounded-xl border bg-card p-4">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="mt-4 h-4 w-32" />
                  <Skeleton className="mt-2 h-4 w-52" />
                </li>
              ))
            : data.map((session) => {
                const Icon = deviceIcons[guessDeviceType(session.userAgent)];
                return (
                  <li
                    key={session.id}
                    className="flex items-start gap-4 rounded-xl border bg-card p-4 shadow-sm"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-full border bg-secondary text-muted-foreground">
                      <Icon className="size-5" aria-hidden />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium" dir="ltr">
                          {session.deviceName}
                        </p>
                        {session.isCurrent ? (
                          <Badge variant="success">{t("sessions.current")}</Badge>
                        ) : null}
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {t("sessions.ip")}: <span dir="ltr">{session.ipAddress}</span>
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t("sessions.lastActive", {
                          time: formatRelativeTime(
                            session.lastUsedAt ?? session.createdDate,
                            locale,
                            now,
                          ),
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("sessions.signedInAt", {
                          date: formatDateTime(session.createdDate, locale),
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("sessions.expiresAt", {
                          date: formatDateTime(session.refreshTokenExpireDate, locale),
                        })}
                      </p>
                    </div>

                    {!session.isCurrent ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 rounded-full"
                        onClick={() => setTarget(session)}
                      >
                        {t("sessions.revoke")}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
        </ul>
      )}

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title={t("sessions.revokeDialog.title")}
        description={t("sessions.revokeDialog.description", {
          device: target?.deviceName ?? "",
        })}
        confirmLabel={t("sessions.revokeDialog.confirm")}
        onConfirm={confirmRevoke}
      />

      <ConfirmDialog
        open={othersOpen}
        onOpenChange={setOthersOpen}
        title={t("sessions.revokeOthersDialog.title")}
        description={t("sessions.revokeOthersDialog.description")}
        confirmLabel={t("sessions.revokeOthersDialog.confirm")}
        onConfirm={confirmRevokeOthers}
      />
    </div>
  );
}
