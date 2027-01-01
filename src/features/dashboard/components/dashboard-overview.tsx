import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CreditCard,
  FileSearch,
  KeyRound,
  MonitorSmartphone,
  Package,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { usePermission } from "@/features/permissions/use-permission";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ORDER_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { formatCurrency, formatDateTime } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import { listSessions } from "@/services/auth.service";
import {
  getBestSellers,
  getCustomerStatistics,
  getLowStockReport,
  getOrderStatistics,
  getPaymentStatistics,
  getSalesChart,
  getSalesOverview,
  listOrders,
} from "@/services/commerce.service";
import { SalesOverviewChart } from "./sales-overview-chart";
import { SessionsChart } from "./sessions-chart";

type StatTone = "primary" | "success" | "info" | "warning";

const toneClasses: Record<StatTone, string> = {
  primary: "bg-primary/12 text-primary",
  success: "bg-success/12 text-success",
  info: "bg-info/12 text-info",
  warning: "bg-warning/12 text-warning",
};

function StatCard({
  label,
  hint,
  valueText,
  icon: Icon,
  tone,
  delay = 0,
  loading = false,
}: {
  label: string;
  hint: string;
  valueText?: string;
  icon: LucideIcon;
  tone: StatTone;
  delay?: number;
  loading?: boolean;
}) {
  return (
    <article
      className="surface surface-hover animate-fade-up p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted-foreground">{label}</p>
          <div className="mt-3 text-2xl font-bold tabular-nums tracking-tight">
            {loading ? <Skeleton className="h-8 w-24" /> : (valueText ?? "—")}
          </div>
        </div>
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", toneClasses[tone])}>
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-3 truncate text-xs text-muted-foreground">{hint}</p>
    </article>
  );
}

export function DashboardOverview() {
  const { t, locale, formatNumber } = useI18n();
  const { user } = useAuth();
  const permissions = usePermissionContext();

  const canSalesOverview = usePermission("AdminReports", "GetSalesOverview").allowed;
  const canSalesChart = usePermission("AdminReports", "GetSalesChart").allowed;
  const canOrderStats = usePermission("AdminReports", "GetOrderStatistics").allowed;
  const canBestSellers = usePermission("AdminReports", "GetBestSellers").allowed;
  const canLowStock = usePermission("AdminReports", "GetLowStock").allowed;
  const canCustomerStats = usePermission("AdminReports", "GetCustomerStatistics").allowed;
  const canPaymentStats = usePermission("AdminReports", "GetPaymentStatistics").allowed;
  const canOrders = usePermission("AdminOrders", "Get").allowed;
  const canProducts = usePermission("AdminProducts", "Get").allowed;
  const canUsers = usePermission("Users", "Get").allowed;
  const canGroups = usePermission("Groups", "Get").allowed;
  const canAudit = usePermission("AuditLogs", "Search").allowed;
  const canRoles = usePermission("Roles", "GetAll").allowed;

  const salesOverview = useRemoteData(
    canSalesOverview ? "dash-sales-overview" : null,
    (signal) => getSalesOverview({}, signal),
  );
  const salesChart = useRemoteData(
    canSalesChart ? "dash-sales-chart" : null,
    (signal) => getSalesChart({}, signal),
  );
  const orderStats = useRemoteData(
    canOrderStats ? "dash-order-stats" : null,
    (signal) => getOrderStatistics({}, signal),
  );
  const bestSellers = useRemoteData(
    canBestSellers ? "dash-best-sellers" : null,
    (signal) => getBestSellers({ topCount: 6 }, signal),
  );
  const lowStock = useRemoteData(
    canLowStock ? "dash-low-stock" : null,
    (signal) => getLowStockReport({ page: 1, pageSize: 6 }, signal),
  );
  const customerStats = useRemoteData(
    canCustomerStats ? "dash-customer-stats" : null,
    (signal) => getCustomerStatistics({}, signal),
  );
  const paymentStats = useRemoteData(
    canPaymentStats ? "dash-payment-stats" : null,
    (signal) => getPaymentStatistics({}, signal),
  );
  const recentOrders = useRemoteData(
    canOrders ? "dash-recent-orders" : null,
    (signal) => listOrders({ pageNumber: 1, pageSize: 6 }, signal),
  );
  const sessions = useRemoteData("dashboard-sessions", listSessions);

  const name = user
    ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.userName
    : "";

  const anyFailed =
    permissions.failed ||
    salesOverview.failed ||
    salesChart.failed ||
    orderStats.failed ||
    bestSellers.failed ||
    lowStock.failed ||
    customerStats.failed ||
    paymentStats.failed ||
    recentOrders.failed;

  const currencyLabel = salesOverview.data?.currency === "IRT" ? "تومان" : "ریال";

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <section className="relative overflow-hidden rounded-2xl border bg-linear-to-br from-primary/15 via-primary/5 to-transparent p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              {name ? t("dashboard.greetingNamed", { name }) : t("dashboard.greeting")}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {t("dashboard.subtitle")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {anyFailed ? (
                <Badge variant="warning">{t("dashboard.statusPartial")}</Badge>
              ) : (
                <Badge variant="success">
                  <span className="size-1.5 rounded-full bg-current" aria-hidden />
                  {t("dashboard.statusLive")}
                </Badge>
              )}
              <Badge variant="outline">
                {formatNumber(permissions.items.length)} مجوز منو فعال
              </Badge>
            </div>
          </div>

          {canOrders || canProducts ? (
            <div className="flex flex-wrap gap-2">
              {canOrders ? (
                <Link
                  to="/orders"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
                >
                  <ShoppingBag className="size-4" aria-hidden />
                  مدیریت سفارش‌ها
                </Link>
              ) : null}
              {canProducts ? (
                <Link
                  to="/products"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3.5 text-sm font-medium hover:bg-accent"
                >
                  <Package className="size-4" aria-hidden />
                  مدیریت محصولات
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* Primary E-commerce KPI Cards */}
      {(canSalesOverview || canCustomerStats || canPaymentStats || canLowStock) && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="شاخص‌های کلیدی فروش">
          {canSalesOverview ? (
            <StatCard
              label="فروش خالص"
              hint={`میانگین هر سفارش: ${
                salesOverview.data
                  ? formatCurrency(salesOverview.data.averageOrderValue, locale, currencyLabel)
                  : "—"
              }`}
              valueText={
                salesOverview.data
                  ? formatCurrency(salesOverview.data.netRevenue, locale, currencyLabel)
                  : undefined
              }
              loading={salesOverview.loading}
              icon={TrendingUp}
              tone="primary"
              delay={0}
            />
          ) : null}

          {canSalesOverview ? (
            <StatCard
              label="کل سفارش‌ها"
              hint={`در انتظار: ${formatNumber(salesOverview.data?.pendingOrders ?? 0)} | تحویل شده: ${formatNumber(salesOverview.data?.deliveredOrders ?? 0)}`}
              valueText={
                salesOverview.data ? formatNumber(salesOverview.data.totalOrders) : undefined
              }
              loading={salesOverview.loading}
              icon={ShoppingBag}
              tone="info"
              delay={40}
            />
          ) : null}

          {canCustomerStats ? (
            <StatCard
              label="مشتریان فروشگاه"
              hint={`مشتریان فعال: ${formatNumber(customerStats.data?.activeCustomers ?? 0)} | دارای سفارش: ${formatNumber(customerStats.data?.customersWithOrders ?? 0)}`}
              valueText={
                customerStats.data ? formatNumber(customerStats.data.totalCustomers) : undefined
              }
              loading={customerStats.loading}
              icon={Users}
              tone="success"
              delay={80}
            />
          ) : null}

          {canLowStock ? (
            <StatCard
              label="هشدار کمبود موجودی"
              hint="اقلام با موجودی زیر حد آستانه انبار"
              valueText={
                lowStock.data ? formatNumber(lowStock.data.totalCount) : undefined
              }
              loading={lowStock.loading}
              icon={AlertTriangle}
              tone="warning"
              delay={120}
            />
          ) : canPaymentStats ? (
            <StatCard
              label="پرداخت‌های موفق"
              hint={`ناموفق: ${formatNumber(paymentStats.data?.failedPayments ?? 0)} | مسترد شده: ${formatNumber(paymentStats.data?.refundedPayments ?? 0)}`}
              valueText={
                paymentStats.data ? formatNumber(paymentStats.data.succeededPayments) : undefined
              }
              loading={paymentStats.loading}
              icon={CreditCard}
              tone="success"
              delay={120}
            />
          ) : null}
        </section>
      )}

      {/* Sales Chart + Order Status / Payment Summary */}
      {(canSalesChart || canOrderStats || canPaymentStats) && (
        <div className="grid gap-4 xl:grid-cols-5">
          {canSalesChart ? (
            <section className="surface p-5 xl:col-span-3">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold">نمودار فروش ۳۰ روز اخیر</h3>
                  <p className="text-xs text-muted-foreground">
                    روند روزانه مبلغ فروش ثبت‌شده در فروشگاه
                  </p>
                </div>
                {canSalesChart ? (
                  <Link
                    to="/reports"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    گزارش‌های کامل
                    <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
                  </Link>
                ) : null}
              </div>
              {salesChart.loading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <SalesOverviewChart
                  points={salesChart.data ?? []}
                  currency={currencyLabel}
                />
              )}
            </section>
          ) : null}

          <section
            className={cn(
              "surface flex flex-col gap-4 p-5",
              canSalesChart ? "xl:col-span-2" : "xl:col-span-5",
            )}
          >
            {canOrderStats ? (
              <div>
                <h3 className="text-base font-semibold">توزیع وضعیت سفارش‌ها</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  آمار وضعیت فعلی سفارش‌ها در سیستم
                </p>
                {orderStats.loading ? (
                  <div className="mt-4 space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    {(orderStats.data?.statusDistribution ?? []).length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">
                        سفارشی برای نمایش آمار وجود ندارد.
                      </p>
                    ) : (
                      (orderStats.data?.statusDistribution ?? []).map((item) => {
                        const meta = ORDER_STATUS_META[item.status] ?? {
                          label: String(item.status),
                          tone: "outline" as const,
                        };
                        return (
                          <div
                            key={item.status}
                            className="flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <Badge variant={meta.tone}>{meta.label}</Badge>
                              <span className="font-semibold tabular-nums">
                                {formatNumber(item.count)} سفارش
                              </span>
                            </div>
                            <span className="tabular-nums text-muted-foreground">
                              {formatCurrency(item.totalAmount, locale, currencyLabel)}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            ) : null}

            {canPaymentStats ? (
              <div className="border-t pt-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Wallet className="size-4 text-primary" aria-hidden />
                    جمع پرداخت‌های موفق
                  </span>
                  <span className="font-bold tabular-nums text-success">
                    {paymentStats.data
                      ? formatCurrency(
                          paymentStats.data.totalSucceededAmount,
                          locale,
                          currencyLabel,
                        )
                      : "—"}
                  </span>
                </div>
                {paymentStats.data && paymentStats.data.totalRefundedAmount > 0 ? (
                  <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>کل مبالغ مستردشده</span>
                    <span className="tabular-nums text-destructive">
                      {formatCurrency(
                        paymentStats.data.totalRefundedAmount,
                        locale,
                        currencyLabel,
                      )}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* Recent Orders + Best Sellers + Low Stock */}
      {(canOrders || canBestSellers || canLowStock) && (
        <div className="grid gap-4 lg:grid-cols-3">
          {canOrders ? (
            <section className="surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold">آخرین سفارش‌ها</h3>
                <Link to="/orders" className="text-xs font-medium text-primary hover:underline">
                  مشاهده همه
                </Link>
              </div>
              {recentOrders.loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (recentOrders.data?.items ?? []).length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">سفارشی ثبت نشده است.</p>
              ) : (
                <ul className="divide-y">
                  {(recentOrders.data?.items ?? []).map((order) => {
                    const statusMeta = ORDER_STATUS_META[order.status];
                    return (
                      <li key={order.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            #{order.orderNumber} — {order.recipientName}
                          </p>
                          <p className="text-muted-foreground">
                            {formatDateTime(order.createdDate, locale)}
                          </p>
                        </div>
                        <div className="shrink-0 text-end">
                          <Badge variant={statusMeta?.tone ?? "outline"}>
                            {statusMeta?.label ?? order.status}
                          </Badge>
                          <p className="mt-1 font-medium tabular-nums">
                            {formatCurrency(order.payableAmount, locale, currencyLabel)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ) : null}

          {canBestSellers ? (
            <section className="surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold">پرفروش‌ترین محصولات</h3>
                <Link to="/products" className="text-xs font-medium text-primary hover:underline">
                  محصولات
                </Link>
              </div>
              {bestSellers.loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (bestSellers.data ?? []).length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  آماری از فروش محصولات ثبت نشده است.
                </p>
              ) : (
                <ul className="divide-y">
                  {(bestSellers.data ?? []).map((item) => (
                    <li key={item.productId} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{item.productName}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{item.sku}</p>
                      </div>
                      <div className="shrink-0 text-end">
                        <span className="font-bold tabular-nums text-primary">
                          {formatNumber(item.totalQuantitySold)} عدد
                        </span>
                        <p className="tabular-nums text-muted-foreground">
                          {formatCurrency(item.totalRevenue, locale, currencyLabel)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {canLowStock ? (
            <section className="surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold">هشدارهای موجودی</h3>
                <Link to="/inventory" className="text-xs font-medium text-primary hover:underline">
                  انبار
                </Link>
              </div>
              {lowStock.loading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (lowStock.data?.items ?? []).length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  تمامی کالاها دارای موجودی کافی هستند.
                </p>
              ) : (
                <ul className="divide-y">
                  {(lowStock.data?.items ?? []).map((inv) => (
                    <li key={inv.inventoryId} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {inv.productName}
                          {inv.variantName ? ` (${inv.variantName})` : ""}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">{inv.sku}</p>
                      </div>
                      <Badge variant={inv.availableQuantity === 0 ? "destructive" : "warning"}>
                        {formatNumber(inv.availableQuantity)} / {formatNumber(inv.minimumStockThreshold)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </div>
      )}

      {/* Sessions & Security Overview */}
      <section className="surface p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">{t("dashboard.chart.title")}</h3>
            <p className="text-xs text-muted-foreground">{t("dashboard.chart.description")}</p>
          </div>
          <Link
            to="/sessions"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <Activity className="size-3.5" aria-hidden />
            {t("dashboard.recentSessions.viewAll")}
          </Link>
        </div>
        {sessions.loading ? (
          <Skeleton className="h-52 w-full" />
        ) : (
          <SessionsChart createdDates={(sessions.data ?? []).map((s) => s.createdDate)} />
        )}
      </section>

      {/* Quick Links */}
      <section aria-label={t("dashboard.quickLinks.title")} className="flex flex-wrap gap-3">
        {canUsers ? (
          <Link
            to="/users"
            className="surface surface-hover inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium"
          >
            <Users className="size-4 text-primary" aria-hidden />
            {t("dashboard.quickLinks.users")}
          </Link>
        ) : null}
        {canGroups ? (
          <Link
            to="/groups"
            className="surface surface-hover inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium"
          >
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            {t("dashboard.quickLinks.groups")}
          </Link>
        ) : null}
        {canRoles ? (
          <Link
            to="/roles"
            className="surface surface-hover inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium"
          >
            <KeyRound className="size-4 text-primary" aria-hidden />
            {t("roles.title")}
          </Link>
        ) : null}
        {canAudit ? (
          <Link
            to="/audit-logs"
            className="surface surface-hover inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium"
          >
            <FileSearch className="size-4 text-primary" aria-hidden />
            {t("dashboard.quickLinks.auditLogs")}
          </Link>
        ) : null}
        <Link
          to="/sessions"
          className="surface surface-hover inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium"
        >
          <MonitorSmartphone className="size-4 text-primary" aria-hidden />
          {t("dashboard.quickLinks.sessions")}
        </Link>
      </section>
    </div>
  );
}
