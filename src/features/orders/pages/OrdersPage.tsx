import { Eye, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/features/permissions/use-permission";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import {
  ORDER_PAYMENT_STATUS_META,
  ORDER_STATUS_META,
} from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listOrders } from "@/services/commerce.service";
import { OrderPaymentStatus, OrderStatus, type OrderDto } from "@/types/ecommerce";
import { OrderDetailsDialog } from "../components/order-details-dialog";

export function OrdersPage() {
  const { locale, formatNumber } = useI18n();
  const { allowed: canGetById } = usePermission("AdminOrders", "GetById");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const { data, loading, failed, reload } = useRemoteData(
    `orders:${page}:${debouncedSearch}:${statusFilter}:${paymentFilter}`,
    (signal) =>
      listOrders(
        {
          pageNumber: page,
          pageSize: 20,
          search: debouncedSearch || undefined,
          status: statusFilter !== "all" ? (Number(statusFilter) as OrderStatus) : undefined,
          paymentStatus:
            paymentFilter !== "all"
              ? (Number(paymentFilter) as OrderPaymentStatus)
              : undefined,
        },
        signal,
      ),
  );

  const columns: DataTableColumn<OrderDto>[] = [
    {
      id: "orderNumber",
      header: "شماره سفارش",
      cell: (row) => (
        <div>
          <span className="font-mono font-semibold" dir="ltr">
            #{row.orderNumber}
          </span>
          <p className="text-xs text-muted-foreground">
            {formatNumber(row.itemsCount)} قلم کالا
          </p>
        </div>
      ),
    },
    {
      id: "recipient",
      header: "خریدار / مقصد",
      cell: (row) => (
        <div className="text-xs">
          <p className="font-medium text-sm">{row.recipientName}</p>
          <p className="text-muted-foreground">
            {row.province}، {row.city} —{" "}
            <span className="font-mono" dir="ltr">
              {row.recipientMobile}
            </span>
          </p>
        </div>
      ),
    },
    {
      id: "payable",
      header: "مبلغ نهایی",
      cell: (row) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(
            row.payableAmount,
            locale,
            row.currency === "IRT" ? "تومان" : "ریال",
          )}
        </span>
      ),
      sortValue: (row) => row.payableAmount,
    },
    {
      id: "status",
      header: "وضعیت سفارش",
      cell: (row) => {
        const meta = ORDER_STATUS_META[row.status];
        return <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.status}</Badge>;
      },
    },
    {
      id: "paymentStatus",
      header: "پرداخت",
      cell: (row) => {
        const meta = ORDER_PAYMENT_STATUS_META[row.paymentStatus];
        return (
          <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.paymentStatus}</Badge>
        );
      },
    },
    {
      id: "createdDate",
      header: "تاریخ ثبت",
      hideOnMobile: true,
      cell: (row) => <DateDisplay value={row.createdDate} className="text-xs" />,
      sortValue: (row) => row.createdDate,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت سفارش‌ها"
        description="مشاهده جزئیات سفارش‌ها، پیگیری پرداخت و ارسال، و تغییر وضعیت مجاز سفارش"
        crumbs={[{ label: "مدیریت سفارش‌ها" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست سفارش‌ها"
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
          <>
            <SearchableSelect<string>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه وضعیت‌های سفارش" },
                ...Object.entries(ORDER_STATUS_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                })),
              ]}
              className="w-44"
            />
            <SearchableSelect<string>
              value={paymentFilter}
              onChange={(v) => {
                setPaymentFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه وضعیت‌های پرداخت" },
                ...Object.entries(ORDER_PAYMENT_STATUS_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                })),
              ]}
              className="w-44"
            />
          </>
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
        actions={
          canGetById
            ? (row) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedOrderId(row.id)}
                >
                  <Eye className="size-4 text-primary" aria-hidden />
                  جزئیات
                </Button>
              )
            : undefined
        }
        empty={{
          icon: <ShoppingBag className="size-5" aria-hidden />,
          title: "سفارشی یافت نشد",
          description: "سفارشی با این فیلترها ثبت نشده است.",
        }}
      />

      <OrderDetailsDialog
        open={selectedOrderId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedOrderId(null);
        }}
        orderId={selectedOrderId}
        onUpdated={reload}
      />
    </div>
  );
}
