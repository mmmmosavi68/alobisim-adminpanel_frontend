import { Eye, MapPin, Power, ShoppingBag, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ORDER_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  getCustomerAddresses,
  getCustomerById,
  getCustomerOrders,
  listCustomers,
  setCustomerStatus,
} from "@/services/commerce.service";
import type {
  CustomerAddressDto,
  CustomerProfileDto,
  CustomerSummaryDto,
  OrderDto,
} from "@/types/ecommerce";

export function CustomersPage() {
  const { allowed: canDetails } = usePermission("AdminCustomers", "GetById");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `customers:${page}:${debouncedSearch}:${activeFilter}`,
    (signal) =>
      listCustomers(
        {
          page,
          pageSize: 20,
          search: debouncedSearch || undefined,
          isActive: activeFilter === "all" ? undefined : activeFilter === "active",
        },
        signal,
      ),
  );

  const [detailTarget, setDetailTarget] = useState<CustomerSummaryDto | null>(null);
  const [statusTarget, setStatusTarget] = useState<CustomerSummaryDto | null>(null);

  async function toggleStatus() {
    if (!statusTarget) return;
    await setCustomerStatus(statusTarget.id, !statusTarget.isActive);
    toast.success(statusTarget.isActive ? "مشتری غیرفعال شد." : "مشتری فعال شد.");
    setStatusTarget(null);
    reload();
  }

  const columns: DataTableColumn<CustomerSummaryDto>[] = [
    {
      id: "name",
      header: "نام مشتری",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.fullName || row.userName}</p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {row.userName}
          </p>
        </div>
      ),
    },
    {
      id: "phone",
      header: "تلفن همراه",
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs">
          {row.phoneNumber || "—"}
        </span>
      ),
    },
    {
      id: "email",
      header: "ایمیل",
      hideOnMobile: true,
      cell: (row) => (
        <span dir="ltr" className="text-xs text-muted-foreground">
          {row.emailAddress || "—"}
        </span>
      ),
    },
    {
      id: "created",
      header: "تاریخ عضویت",
      hideOnMobile: true,
      cell: (row) => <DateDisplay value={row.createdDate} mode="date" className="text-xs" />,
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت مشتریان"
        description="مشاهده اطلاعات مشتریان، نشانی‌ها، سوابق سفارش‌ها و کنترل وضعیت حساب مشتریان"
        crumbs={[{ label: "مدیریت مشتریان" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست مشتریان"
        loading={loading}
        failed={failed}
        onRetry={reload}
        serverSearch={{
          value: search,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
        }}
        toolbar={
          <SearchableSelect<string>
            value={activeFilter}
            onChange={(v) => {
              setActiveFilter(v);
              setPage(1);
            }}
            options={[
              { value: "all", label: "همه مشتریان" },
              { value: "active", label: "فعال" },
              { value: "inactive", label: "غیرفعال" },
            ]}
            className="w-40"
          />
        }
        serverPagination={
          data
            ? {
                page: data.pageNumber,
                pageSize: data.pageSize,
                total: data.totalCount,
                onPageChange: setPage,
              }
            : undefined
        }
        actions={(row) => (
          <div className="inline-flex items-center gap-1">
            {canDetails ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDetailTarget(row)}
              >
                <Eye className="size-4 text-primary" aria-hidden />
                جزئیات
              </Button>
            ) : null}
            <Can controller="AdminCustomers" action="SetStatus">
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
          icon: <Users className="size-5" aria-hidden />,
          title: "مشتری یافت نشد",
          description: "مشتری با این مشخصات در سیستم ثبت نشده است.",
        }}
      />

      <FormDialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
        title={`پرونده مشتری: ${detailTarget?.fullName || detailTarget?.userName || ""}`}
        size="xl"
      >
        {detailTarget ? <CustomerDetailBody customerId={detailTarget.id} /> : null}
      </FormDialog>

      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
        title={statusTarget?.isActive ? "غیرفعال‌سازی حساب مشتری" : "فعال‌سازی حساب مشتری"}
        description={`آیا از ${statusTarget?.isActive ? "غیرفعال‌سازی" : "فعال‌سازی"} حساب «${statusTarget?.fullName || statusTarget?.userName || ""}» اطمینان دارید؟`}
        confirmLabel={statusTarget?.isActive ? "غیرفعال کن" : "فعال کن"}
        variant={statusTarget?.isActive ? "destructive" : "default"}
        onConfirm={toggleStatus}
      />
    </div>
  );
}

function CustomerDetailBody({ customerId }: { customerId: string }) {
  const { locale } = useI18n();
  const { notifyError } = useApiError();
  const { allowed: canAddresses } = usePermission("AdminCustomers", "GetAddresses");
  const { allowed: canOrders } = usePermission("AdminCustomers", "GetOrders");

  const [profile, setProfile] = useState<CustomerProfileDto | null>(null);
  const [addresses, setAddresses] = useState<CustomerAddressDto[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getCustomerById(customerId, controller.signal),
      canAddresses ? getCustomerAddresses(customerId, controller.signal) : Promise.resolve([]),
      canOrders
        ? getCustomerOrders(customerId, { page: 1, pageSize: 20 }, controller.signal).then(
            (r) => r.items,
          )
        : Promise.resolve([]),
    ])
      .then(([p, a, o]) => {
        if (controller.signal.aborted) return;
        setProfile(p);
        setAddresses(a);
        setOrders(o);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        notifyError(err);
        setLoading(false);
      });
    return () => controller.abort();
  }, [customerId, canAddresses, canOrders, notifyError]);

  if (loading || !profile) {
    return (
      <div className="space-y-3 py-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="profile" className="space-y-4">
      <TabsList>
        <TabsTrigger value="profile">اطلاعات پایه</TabsTrigger>
        {canAddresses ? (
          <TabsTrigger value="addresses">نشانی‌ها ({addresses.length})</TabsTrigger>
        ) : null}
        {canOrders ? (
          <TabsTrigger value="orders">سفارش‌ها ({orders.length})</TabsTrigger>
        ) : null}
      </TabsList>

      <TabsContent value="profile">
        <div className="grid gap-3 rounded-xl border bg-muted/20 p-4 text-sm sm:grid-cols-2">
          <div>
            نام و نام خانوادگی:{" "}
            <strong>
              {`${profile.firstName ?? ""} ${profile.lastName ?? ""}`.trim() || "—"}
            </strong>
          </div>
          <div>
            نام کاربری: <span className="font-mono">{profile.userName}</span>
          </div>
          <div>
            تلفن همراه: <span className="font-mono" dir="ltr">{profile.phoneNumber || "—"}</span>
          </div>
          <div>
            ایمیل: <span dir="ltr">{profile.emailAddress || "—"}</span>
          </div>
          <div>تاریخ عضویت: <DateDisplay value={profile.createdDate} /></div>
        </div>
      </TabsContent>

      {canAddresses ? (
        <TabsContent value="addresses" className="space-y-2">
          {addresses.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              نشانی ثبت نشده است.
            </p>
          ) : (
            addresses.map((addr) => (
              <div key={addr.id} className="rounded-lg border p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-sm">
                    <MapPin className="size-4 text-primary" aria-hidden />
                    {addr.title} — {addr.recipientName}
                  </span>
                  {addr.isDefault ? <Badge variant="info">پیش‌فرض</Badge> : null}
                </div>
                <p className="text-muted-foreground">
                  {addr.province}، {addr.city}، {addr.addressDetails}
                </p>
                <p className="text-muted-foreground">
                  کد پستی: <span className="font-mono">{addr.postalCode}</span> | موبایل:{" "}
                  <span className="font-mono" dir="ltr">{addr.mobileNumber}</span>
                </p>
              </div>
            ))
          )}
        </TabsContent>
      ) : null}

      {canOrders ? (
        <TabsContent value="orders" className="space-y-2">
          {orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              سفارشی ثبت نشده است.
            </p>
          ) : (
            orders.map((ord) => {
              const meta = ORDER_STATUS_META[ord.status];
              return (
                <div
                  key={ord.id}
                  className="flex items-center justify-between rounded-lg border p-3 text-xs"
                >
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-semibold">
                      <ShoppingBag className="size-3.5 text-primary" aria-hidden />
                      #{ord.orderNumber}
                    </p>
                    <p className="text-muted-foreground">
                      <DateDisplay value={ord.createdDate} />
                    </p>
                  </div>
                  <div className="text-end">
                    <Badge variant={meta?.tone ?? "outline"}>{meta?.label}</Badge>
                    <p className="mt-1 font-bold tabular-nums">
                      {formatCurrency(ord.payableAmount, locale)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>
      ) : null}
    </Tabs>
  );
}
