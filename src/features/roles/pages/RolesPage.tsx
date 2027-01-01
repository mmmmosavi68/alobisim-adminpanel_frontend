import { KeyRound, Loader2, Pencil, Plus, Power, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createRole,
  listManageRoles,
  setRoleStatus,
  updateRole,
} from "@/services/roles.service";
import type { RoleAdminDto } from "@/types/ecommerce";
import { RolePermissionsDialog } from "../components/role-permissions-dialog";

export function RolesPage() {
  const { t, formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();
  const { reload: reloadPermissions } = usePermissionContext();
  const { data, loading, failed, reload } = useRemoteData("roles-manage", listManageRoles);

  const { allowed: canViewPermissions } = usePermission("Roles", "GetPermissions");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RoleAdminDto | null>(null);
  const [nameFa, setNameFa] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [statusTarget, setStatusTarget] = useState<RoleAdminDto | null>(null);
  const [permTarget, setPermTarget] = useState<RoleAdminDto | null>(null);

  function openCreate() {
    setEditing(null);
    setNameFa("");
    setNameEn("");
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(role: RoleAdminDto) {
    setEditing(role);
    setNameFa(role.nameFa);
    setNameEn(role.nameEn);
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!nameFa.trim() || !nameEn.trim()) {
      setFormError("عنوان فارسی و نام انگلیسی نقش الزامی است.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        await updateRole(editing.id, { nameFa: nameFa.trim(), nameEn: nameEn.trim() });
        toast.success("نقش با موفقیت ویرایش شد.");
      } else {
        await createRole({ nameFa: nameFa.trim(), nameEn: nameEn.trim() });
        toast.success("نقش جدید با موفقیت ایجاد شد.");
      }
      setFormOpen(false);
      reload();
    } catch (error) {
      setFormError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus() {
    if (!statusTarget) return;
    try {
      await setRoleStatus(statusTarget.id, !statusTarget.isActive);
      reloadPermissions();
      toast.success(statusTarget.isActive ? "نقش غیرفعال شد." : "نقش فعال شد.");
      setStatusTarget(null);
      reload();
    } catch (error) {
      notifyError(error);
      throw error;
    }
  }

  const columns: DataTableColumn<RoleAdminDto>[] = [
    {
      id: "id",
      header: t("roles.columns.id"),
      cell: (row) => <span className="tabular-nums">{formatNumber(row.id)}</span>,
      sortValue: (row) => row.id,
      className: "w-20",
    },
    {
      id: "nameFa",
      header: t("roles.columns.nameFa"),
      cell: (row) => <span className="font-medium">{row.nameFa}</span>,
      sortValue: (row) => row.nameFa,
    },
    {
      id: "nameEn",
      header: t("roles.columns.nameEn"),
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs text-muted-foreground">
          {row.nameEn}
        </span>
      ),
      sortValue: (row) => row.nameEn,
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => <StatusBadge active={row.isActive} />,
      sortValue: (row) => (row.isActive ? 1 : 0),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت نقش‌ها و مجوزها"
        description="تعریف نقش‌های مدیریتی، فعال‌سازی یا غیرفعال‌سازی و تخصیص دسترسی منوها به هر نقش"
        crumbs={[{ label: "مدیریت نقش‌ها" }]}
        actions={
          <Can controller="Roles" action="Create">
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              ایجاد نقش
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        rows={data}
        getRowId={(r) => r.id}
        caption="فهرست نقش‌های سامانه"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.nameFa, r.nameEn, r.id]}
        actions={(row) => (
          <div className="inline-flex items-center gap-1">
            {canViewPermissions ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPermTarget(row)}
                title="مجوزهای نقش"
              >
                <ShieldCheck className="size-4 text-primary" aria-hidden />
                مجوزها
              </Button>
            ) : null}
            <Can controller="Roles" action="Update">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => openEdit(row)}
                title="ویرایش نقش"
              >
                <Pencil className="size-4" aria-hidden />
              </Button>
            </Can>
            <Can controller="Roles" action="SetStatus">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setStatusTarget(row)}
                title={row.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"}
              >
                <Power
                  className={row.isActive ? "size-4 text-warning" : "size-4 text-success"}
                  aria-hidden
                />
              </Button>
            </Can>
          </div>
        )}
        empty={{
          icon: <KeyRound className="size-5" aria-hidden />,
          title: t("roles.empty.title"),
          description: t("roles.empty.description"),
        }}
      />

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
        title={editing ? "ویرایش نقش" : "ایجاد نقش جدید"}
        description="نام فارسی و کلید انگلیسی نقش را وارد کنید."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FormAlert message={formError} />
          <div className="space-y-1.5">
            <Label htmlFor="role-name-fa">
              عنوان فارسی نقش <span className="text-destructive">*</span>
            </Label>
            <Input
              id="role-name-fa"
              value={nameFa}
              onChange={(e) => setNameFa(e.target.value)}
              maxLength={50}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="role-name-en">
              نام انگلیسی (کلید) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="role-name-en"
              dir="ltr"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              maxLength={50}
              required
              disabled={editing?.nameEn.toUpperCase() === "ADMIN"}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setFormOpen(false)}
            >
              انصراف
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {editing ? "ذخیره تغییرات" : "ایجاد نقش"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
        title={statusTarget?.isActive ? "غیرفعال‌سازی نقش" : "فعال‌سازی نقش"}
        description={`آیا از ${statusTarget?.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"} نقش «${statusTarget?.nameFa ?? ""}» اطمینان دارید؟`}
        confirmLabel={statusTarget?.isActive ? "غیرفعال کن" : "فعال کن"}
        variant={statusTarget?.isActive ? "destructive" : "default"}
        onConfirm={handleToggleStatus}
      />

      <RolePermissionsDialog
        open={permTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPermTarget(null);
        }}
        role={permTarget}
      />
    </div>
  );
}
