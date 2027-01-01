import { MonitorSmartphone, ShieldAlert, Trash2, UserCheck } from "lucide-react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listCustomers } from "@/services/commerce.service";
import {
  listAdministratorSessions,
  listCustomerSessions,
  revokeAdministratorSession,
  revokeCustomerSession,
} from "@/services/sessions.service";
import type { AdminSessionListDto } from "@/types/ecommerce";
import { SessionsList } from "../components/sessions-list";

export function SessionsPage() {
  const { t } = useI18n();
  const { notifyError } = useApiError();

  const { allowed: canAdminSessions } = usePermission("AdminSessions", "GetAdministrators");
  const { allowed: canRevokeAdmin } = usePermission("AdminSessions", "RevokeAdministrator");
  const { allowed: canCustomerSessions } = usePermission("AdminSessions", "GetCustomer");
  const { allowed: canRevokeCustomer } = usePermission("AdminSessions", "RevokeCustomer");
  const { allowed: canListCustomers } = usePermission("AdminCustomers", "Get");

  const adminSessions = useRemoteData(
    canAdminSessions ? "admin-sessions-list" : null,
    listAdministratorSessions,
  );

  const customersData = useRemoteData(
    canCustomerSessions && canListCustomers ? "sessions-customers-select" : null,
    (signal) => listCustomers({ page: 1, pageSize: 100 }, signal),
  );

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerSessions, setCustomerSessions] = useState<AdminSessionListDto[] | undefined>(
    undefined,
  );
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerFailed, setCustomerFailed] = useState(false);

  const [revokeAdminTarget, setRevokeAdminTarget] = useState<AdminSessionListDto | null>(null);
  const [revokeCustomerTarget, setRevokeCustomerTarget] = useState<AdminSessionListDto | null>(null);

  const loadCustomerSessions = useCallback(
    async (customerId: string) => {
      if (!customerId) {
        setCustomerSessions(undefined);
        return;
      }
      setCustomerLoading(true);
      setCustomerFailed(false);
      try {
        const res = await listCustomerSessions(customerId);
        setCustomerSessions(res);
      } catch (err) {
        setCustomerFailed(true);
        notifyError(err);
      } finally {
        setCustomerLoading(false);
      }
    },
    [notifyError],
  );

  async function confirmRevokeAdmin() {
    if (!revokeAdminTarget) return;
    await revokeAdministratorSession(revokeAdminTarget.ownerId, revokeAdminTarget.id);
    toast.success("نشست مدیر با موفقیت خاتمه یافت.");
    setRevokeAdminTarget(null);
    adminSessions.reload();
  }

  async function confirmRevokeCustomer() {
    if (!revokeCustomerTarget) return;
    await revokeCustomerSession(revokeCustomerTarget.ownerId, revokeCustomerTarget.id);
    toast.success("نشست مشتری با موفقیت خاتمه یافت.");
    setRevokeCustomerTarget(null);
    await loadCustomerSessions(selectedCustomerId);
  }

  const adminColumns: DataTableColumn<AdminSessionListDto>[] = [
    {
      id: "owner",
      header: "مدیر",
      cell: (row) => <span className="font-medium">{row.owner || row.ownerId}</span>,
      sortValue: (row) => row.owner,
    },
    {
      id: "deviceName",
      header: "دستگاه",
      cell: (row) => (
        <span dir="ltr" className="text-xs">
          {row.deviceName}
        </span>
      ),
    },
    {
      id: "ipAddress",
      header: "آدرس IP",
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs text-muted-foreground">
          {row.ipAddress}
        </span>
      ),
    },
    {
      id: "createdDate",
      header: "زمان ورود",
      cell: (row) => <DateDisplay value={row.createdDate} className="text-xs" />,
      sortValue: (row) => row.createdDate,
    },
    {
      id: "lastUsedAt",
      header: "آخرین فعالیت",
      cell: (row) => (
        <DateDisplay value={row.lastUsedAt ?? row.createdDate} mode="relative" className="text-xs" />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("sessions.title")}
        description={t("sessions.description")}
        crumbs={[{ label: t("sessions.title") }]}
      />

      {canAdminSessions || canCustomerSessions ? (
        <Tabs defaultValue={canAdminSessions ? "admins" : "mine"} className="space-y-4">
          <TabsList>
            <TabsTrigger value="mine">نشست‌های من</TabsTrigger>
            {canAdminSessions ? (
              <TabsTrigger value="admins">نشست‌های فعال مدیران</TabsTrigger>
            ) : null}
            {canCustomerSessions ? (
              <TabsTrigger value="customers">نشست‌های مشتریان</TabsTrigger>
            ) : null}
          </TabsList>

          <TabsContent value="mine">
            <SessionsList />
          </TabsContent>

          {canAdminSessions ? (
            <TabsContent value="admins">
              <DataTable
                columns={adminColumns}
                rows={adminSessions.data}
                getRowId={(r) => r.id}
                caption="نشست‌های فعال مدیران"
                loading={adminSessions.loading}
                failed={adminSessions.failed}
                onRetry={adminSessions.reload}
                searchText={(r) => [r.owner, r.deviceName, r.ipAddress]}
                actions={
                  canRevokeAdmin
                    ? (row) => (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setRevokeAdminTarget(row)}
                        >
                          <Trash2 className="size-4" aria-hidden />
                          خاتمه نشست
                        </Button>
                      )
                    : undefined
                }
                empty={{
                  icon: <MonitorSmartphone className="size-5" aria-hidden />,
                  title: "نشست فعالی یافت نشد",
                  description: "هیچ نشست فعالی برای مدیران ثبت نشده است.",
                }}
              />
            </TabsContent>
          ) : null}

          {canCustomerSessions ? (
            <TabsContent value="customers" className="space-y-4">
              <div className="surface flex flex-wrap items-end gap-3 p-4">
                <div className="min-w-72 flex-1">
                  <p className="mb-1.5 text-sm font-medium">انتخاب مشتری برای مشاهده نشست‌ها</p>
                  <SearchableSelect<string>
                    value={selectedCustomerId || null}
                    onChange={(val) => {
                      setSelectedCustomerId(val);
                      void loadCustomerSessions(val);
                    }}
                    onClear={() => {
                      setSelectedCustomerId("");
                      setCustomerSessions(undefined);
                    }}
                    options={(customersData.data?.items ?? []).map((c) => ({
                      value: c.id,
                      label: `${c.fullName || c.userName} (${c.phoneNumber || c.emailAddress || c.id.slice(0, 8)})`,
                    }))}
                    placeholder="یک مشتری را انتخاب کنید…"
                  />
                </div>
                {selectedCustomerId ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void loadCustomerSessions(selectedCustomerId)}
                  >
                    بروزرسانی
                  </Button>
                ) : null}
              </div>

              {selectedCustomerId ? (
                <DataTable
                  columns={adminColumns.filter((c) => c.id !== "owner")}
                  rows={customerSessions}
                  getRowId={(r) => r.id}
                  caption="نشست‌های مشتری"
                  loading={customerLoading}
                  failed={customerFailed}
                  onRetry={() => void loadCustomerSessions(selectedCustomerId)}
                  actions={
                    canRevokeCustomer
                      ? (row) => (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setRevokeCustomerTarget(row)}
                          >
                            <ShieldAlert className="size-4" aria-hidden />
                            خاتمه نشست
                          </Button>
                        )
                      : undefined
                  }
                  empty={{
                    icon: <UserCheck className="size-5" aria-hidden />,
                    title: "نشست فعالی وجود ندارد",
                    description: "این مشتری در حال حاضر نشست فعالی ندارد.",
                  }}
                />
              ) : null}
            </TabsContent>
          ) : null}
        </Tabs>
      ) : (
        <SessionsList />
      )}

      <ConfirmDialog
        open={revokeAdminTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeAdminTarget(null);
        }}
        title="خاتمه نشست مدیر"
        description={`نشست کاربر «${revokeAdminTarget?.owner ?? ""}» روی دستگاه «${revokeAdminTarget?.deviceName ?? ""}» باطل شود؟`}
        confirmLabel="خاتمه نشست"
        onConfirm={confirmRevokeAdmin}
      />

      <ConfirmDialog
        open={revokeCustomerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRevokeCustomerTarget(null);
        }}
        title="خاتمه نشست مشتری"
        description={`نشست مشتری روی دستگاه «${revokeCustomerTarget?.deviceName ?? ""}» باطل شود؟`}
        confirmLabel="خاتمه نشست"
        onConfirm={confirmRevokeCustomer}
      />
    </div>
  );
}
