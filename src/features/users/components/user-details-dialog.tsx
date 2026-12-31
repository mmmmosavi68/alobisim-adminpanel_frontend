import { DateDisplay } from "@/components/shared/date-display";
import { FormDialog } from "@/components/shared/form-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { UserSelectDto } from "@/types/users";

type UserDetailsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserSelectDto | null;
};

function DetailItem({
  label,
  value,
  dir,
}: {
  label: string;
  value?: React.ReactNode;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <div dir={dir} className="break-words text-sm font-medium">
        {value ?? "—"}
      </div>
    </div>
  );
}

export function UserDetailsDialog({
  open,
  onOpenChange,
  user,
}: UserDetailsDialogProps) {
  const { t, locale } = useI18n();

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={t("users.details.title")}
      description={t("users.details.description")}
    >
      {user ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
            <div>
              <p className="text-base font-semibold">
                {`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.userName}
              </p>
              <p className="text-xs text-muted-foreground" dir="ltr">
                @{user.userName}
              </p>
            </div>
            <StatusBadge active={user.isActive} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <DetailItem label={t("users.form.phone")} value={user.phoneNumber} dir="ltr" />
            <DetailItem
              label={t("users.details.phoneConfirmed")}
              value={user.phoneNumberConfirmed ? t("common.yes") : t("common.no")}
            />
            <DetailItem label={t("users.form.email")} value={user.emailAddress} dir="ltr" />
            <DetailItem label={t("users.form.nationalCode")} value={user.nationalCode} dir="ltr" />
            <DetailItem label={t("users.form.fatherName")} value={user.fatherName} />
            <DetailItem
              label={t("users.columns.createdDate")}
              value={<DateDisplay value={user.createdDate} />}
            />
            <DetailItem
              label={t("users.columns.lastLogin")}
              value={<DateDisplay value={user.lastLoginDate} />}
            />
            <DetailItem
              label={t("users.details.expireDate")}
              value={<DateDisplay value={user.expireDate} mode="date" />}
            />
          </div>

          <div className="rounded-lg border p-3">
            <p className="mb-2 text-xs text-muted-foreground">{t("users.form.roles")}</p>
            <div className="flex flex-wrap gap-1.5">
              {user.roles.length > 0 ? (
                user.roles.map((r) => (
                  <Badge key={r.id} variant="secondary">
                    {locale === "fa" ? r.nameFa : r.nameEn}
                  </Badge>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">—</span>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </FormDialog>
  );
}
