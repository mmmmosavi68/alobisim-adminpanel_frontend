import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { SalesOverviewChart } from "@/features/dashboard/components/sales-overview-chart";
import { usePermission } from "@/features/permissions/use-permission";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ORDER_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  getBestSellers,
  getCustomerStatistics,
  getLowStockReport,
  getOrderStatistics,
  getPaymentStatistics,
  getSalesChart,
} from "@/services/commerce.service";
import type { BestSellingProductDto, InventoryReportDto } from "@/types/ecommerce";

export function ReportsPage() {
  const { locale, formatNumber } = useI18n();

  const canSalesChart = usePermission("AdminReports", "GetSalesChart").allowed;
  const canOrders = usePermission("AdminReports", "GetOrderStatistics").allowed;
  const canBestSellers = usePermission("AdminReports", "GetBestSellers").allowed;
  const canLowStock = usePermission("AdminReports", "GetLowStock").allowed;
  const canCustomers = usePermission("AdminReports", "GetCustomerStatistics").allowed;
  const canPayments = usePermission("AdminReports", "GetPaymentStatistics").allowed;

  const [fromUtc, setFromUtc] = useState<string | null>(null);
  const [toUtc, setToUtc] = useState<string | null>(null);
  const [lowStockPage, setLowStockPage] = useState(1);

  const rangeKey = `${fromUtc ?? ""}:${toUtc ?? ""}`;
  const query = {
    fromUtc: fromUtc || undefined,
    toUtc: toUtc || undefined,
  };

  const salesChart = useRemoteData(
    canSalesChart ? `rep-chart:${rangeKey}` : null,
    (signal) => getSalesChart(query, signal),
  );
  const orderStats = useRemoteData(
    canOrders ? `rep-orders:${rangeKey}` : null,
    (signal) => getOrderStatistics(query, signal),
  );
  const bestSellers = useRemoteData(
    canBestSellers ? `rep-best:${rangeKey}` : null,
    (signal) => getBestSellers({ ...query, topCount: 15 }, signal),
  );
  const lowStock = useRemoteData(
    canLowStock ? `rep-lowstock:${lowStockPage}` : null,
    (signal) => getLowStockReport({ page: lowStockPage, pageSize: 15 }, signal),
  );
  const customerStats = useRemoteData(
    canCustomers ? `rep-customers:${rangeKey}` : null,
    (signal) => getCustomerStatistics(query, signal),
  );
  const paymentStats = useRemoteData(
    canPayments ? `rep-payments:${rangeKey}` : null,
    (signal) => getPaymentStatistics(query, signal),
  );

  const currency = orderStats.data?.overview.currency === "IRT" ? "تومان" : "ریال";

  const bestSellerColumns: DataTableColumn<BestSellingProductDto>[] = [
    { id: "name", header: "محصول", cell: (r) => <span className="font-medium">{r.productName}</span> },
    {
      id: "sku",
      header: "SKU",
      cell: (r) => <span className="font-mono text-xs text-muted-foreground" dir="ltr">{r.sku}</span>,
    },
    {
      id: "qty",
      header: "تعداد فروش",
      cell: (r) => <span className="font-bold tabular-nums">{formatNumber(r.totalQuantitySold)}</span>,
      sortValue: (r) => r.totalQuantitySold,
    },
    {
      id: "rev",
      header: "درآمد کل",
      cell: (r) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(r.totalRevenue, locale, currency)}
        </span>
      ),
      sortValue: (r) => r.totalRevenue,
    },
  ];

  const lowStockColumns: DataTableColumn<InventoryReportDto>[] = [
    {
      id: "name",
      header: "کالا",
      cell: (r) => (
        <div>
          <p className="font-medium">
            {r.productName}
            {r.variantName ? ` (${r.variantName})` : ""}
          </p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {r.sku}
          </p>
        </div>
      ),
    },
    {
      id: "available",
      header: "موجودی فعلی",
      cell: (r) => (
        <Badge variant={r.availableQuantity === 0 ? "destructive" : "warning"}>
          {formatNumber(r.availableQuantity)}
        </Badge>
      ),
    },
    {
      id: "reserved",
      header: "رزرو",
      cell: (r) => <span className="tabular-nums">{formatNumber(r.reservedQuantity)}</span>,
    },
    {
      id: "min",
      header: "حداقل آستانه",
      cell: (r) => <span className="tabular-nums">{formatNumber(r.minimumStockThreshold)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="گزارش‌ها و آمار فروشگاه"
        description="تحلیل فروش، وضعیت سفارش‌ها، پرفروش‌ترین کالاها، کمبود موجودی، آمار مشتریان و پرداخت‌ها"
        crumbs={[{ label: "گزارش‌ها" }]}
      />

      {/* Date Filter Bar */}
      <section className="surface flex flex-wrap items-end gap-4 p-4">
        <div className="w-64 space-y-1.5">
          <Label>از تاریخ</Label>
          <DateTimePicker value={fromUtc} onChange={setFromUtc} />
        </div>
        <div className="w-64 space-y-1.5">
          <Label>تا تاریخ</Label>
          <DateTimePicker value={toUtc} onChange={setToUtc} />
        </div>
        {(fromUtc || toUtc) ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setFromUtc(null);
              setToUtc(null);
            }}
          >
            پاک کردن بازه
          </Button>
        ) : null}
      </section>

      {/* Summary Stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canOrders && orderStats.data ? (
          <>
            <div className="surface p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>فروش ناخالص</span>
                <TrendingUp className="size-4 text-primary" aria-hidden />
              </div>
              <p className="mt-2 text-xl font-bold tabular-nums">
                {formatCurrency(orderStats.data.overview.grossRevenue, locale, currency)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                فروش خالص: {formatCurrency(orderStats.data.overview.netRevenue, locale, currency)}
              </p>
            </div>
            <div className="surface p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>تعداد سفارش‌ها</span>
                <ShoppingBag className="size-4 text-info" aria-hidden />
              </div>
              <p className="mt-2 text-xl font-bold tabular-nums">
                {formatNumber(orderStats.data.overview.totalOrders)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                تحویل‌شده: {formatNumber(orderStats.data.overview.deliveredOrders)} | لغو:{" "}
                {formatNumber(orderStats.data.overview.cancelledOrders)}
              </p>
            </div>
          </>
        ) : null}

        {canCustomers && customerStats.data ? (
          <div className="surface p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>آمار مشتریان</span>
              <Users className="size-4 text-success" aria-hidden />
            </div>
            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatNumber(customerStats.data.totalCustomers)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              جدید در بازه: {formatNumber(customerStats.data.newCustomersInPeriod)} | خریدار:{" "}
              {formatNumber(customerStats.data.customersWithOrders)}
            </p>
          </div>
        ) : null}

        {canPayments && paymentStats.data ? (
          <div className="surface p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>تراکنش‌های پرداخت</span>
              <CreditCard className="size-4 text-primary" aria-hidden />
            </div>
            <p className="mt-2 text-xl font-bold tabular-nums">
              {formatCurrency(paymentStats.data.totalSucceededAmount, locale, currency)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              موفق: {formatNumber(paymentStats.data.succeededPayments)} | ناموفق:{" "}
              {formatNumber(paymentStats.data.failedPayments)}
            </p>
          </div>
        ) : null}
      </section>

      {canSalesChart ? (
        <section className="surface space-y-3 p-5">
          <div className="flex items-center gap-2">
            <BarChart3 className="size-5 text-primary" aria-hidden />
            <h2 className="font-semibold">روند فروش در بازه انتخابی</h2>
          </div>
          {salesChart.loading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <SalesOverviewChart points={salesChart.data ?? []} currency={currency} />
          )}
        </section>
      ) : null}

      {canOrders && orderStats.data ? (
        <section className="surface space-y-3 p-5">
          <h2 className="font-semibold">توزیع وضعیت سفارش‌ها</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {orderStats.data.statusDistribution.map((st) => {
              const meta = ORDER_STATUS_META[st.status];
              return (
                <div key={st.status} className="rounded-lg border p-3 text-xs">
                  <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? st.status}</Badge>
                  <p className="mt-2 text-lg font-bold tabular-nums">
                    {formatNumber(st.count)} سفارش
                  </p>
                  <p className="text-muted-foreground tabular-nums">
                    {formatCurrency(st.totalAmount, locale, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {canBestSellers ? (
          <DataTable
            columns={bestSellerColumns}
            rows={bestSellers.data}
            getRowId={(r) => r.productId}
            caption="پرفروش‌ترین محصولات"
            loading={bestSellers.loading}
            failed={bestSellers.failed}
            onRetry={bestSellers.reload}
            empty={{
              icon: <TrendingUp className="size-5" aria-hidden />,
              title: "داده‌ای یافت نشد",
              description: "در این بازه فروشی ثبت نشده است.",
            }}
          />
        ) : null}

        {canLowStock ? (
          <DataTable
            columns={lowStockColumns}
            rows={lowStock.data?.items}
            getRowId={(r) => r.inventoryId}
            caption="گزارش کمبود موجودی انبار"
            loading={lowStock.loading}
            failed={lowStock.failed}
            onRetry={lowStock.reload}
            serverPagination={
              lowStock.data
                ? {
                    page: lowStock.data.pageNumber,
                    pageSize: lowStock.data.pageSize,
                    total: lowStock.data.totalCount,
                    onPageChange: setLowStockPage,
                  }
                : undefined
            }
            empty={{
              icon: <AlertTriangle className="size-5" aria-hidden />,
              title: "کالای کم‌موجودی وجود ندارد",
              description: "تمامی کالاها بالاتر از حداقل آستانه هستند.",
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
