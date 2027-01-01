import { CreditCard, Eye, RotateCcw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import {
  PAYMENT_STATUS_META,
  REFUND_STATUS_META,
} from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listPayments, refundPayment } from "@/services/commerce.service";
import { PaymentStatus, type PaymentAdminDto } from "@/types/ecommerce";

export function PaymentsPage() {
  const { locale } = useI18n();
  const { errorText } = useApiError();

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `payments:${page}:${statusFilter}`,
    (signal) =>
      listPayments(
        {
          page,
          pageSize: 20,
          status:
            statusFilter !== "all" ? (Number(statusFilter) as PaymentStatus) : undefined,
        },
        signal,
      ),
  );

  const [detailTarget, setDetailTarget] = useState<PaymentAdminDto | null>(null);
  const [refundTarget, setRefundTarget] = useState<PaymentAdminDto | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundError, setRefundError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  function openRefund(p: PaymentAdminDto) {
    const remaining = Math.max(0, p.amount - p.refundedAmount);
    setRefundTarget(p);
    setRefundAmount(String(remaining));
    setRefundReason("");
    setRefundError(null);
  }

  function handleRefundForm(event: FormEvent) {
    event.preventDefault();
    if (!refundTarget) return;
    const amt = Number(refundAmount);
    const maxAllowed = refundTarget.amount - refundTarget.refundedAmount;
    if (!Number.isFinite(amt) || amt <= 0 || amt > maxAllowed) {
      setRefundError(`مبلغ استرداد باید بین ۱ تا ${maxAllowed.toLocaleString()} باشد.`);
      return;
    }
    if (!refundReason.trim()) {
      setRefundError("علت استرداد الزامی است.");
      return;
    }
    setRefundError(null);
    setConfirmOpen(true);
  }

  async function executeRefund() {
    if (!refundTarget) return;
    await refundPayment(refundTarget.id, {
      amount: Number(refundAmount),
      reason: refundReason.trim(),
    });
    toast.success("درخواست استرداد وجه با موفقیت انجام شد.");
    setRefundTarget(null);
    reload();
  }

  const columns: DataTableColumn<PaymentAdminDto>[] = [
    {
      id: "order",
      header: "سفارش / درگاه",
      cell: (row) => (
        <div>
          <p className="font-mono font-semibold text-xs" dir="ltr">
            {row.orderNumber ? `#${row.orderNumber}` : row.orderId.slice(0, 8)}
          </p>
          <p className="text-xs text-muted-foreground">{row.gatewayName}</p>
        </div>
      ),
    },
    {
      id: "amount",
      header: "مبلغ پرداخت",
      cell: (row) => (
        <div className="text-xs tabular-nums">
          <p className="font-semibold">
            {formatCurrency(row.amount, locale, row.currency === "IRT" ? "تومان" : "ریال")}
          </p>
          {row.refundedAmount > 0 ? (
            <p className="text-destructive">
              مستردشده:{" "}
              {formatCurrency(
                row.refundedAmount,
                locale,
                row.currency === "IRT" ? "تومان" : "ریال",
              )}
            </p>
          ) : null}
        </div>
      ),
      sortValue: (row) => row.amount,
    },
    {
      id: "ref",
      header: "شماره پیگیری",
      hideOnMobile: true,
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground" dir="ltr">
          {row.gatewayReferenceId || row.trackingCode || row.authority || "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => {
        const meta = PAYMENT_STATUS_META[row.status];
        return <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.status}</Badge>;
      },
    },
    {
      id: "date",
      header: "تاریخ",
      hideOnMobile: true,
      cell: (row) => <DateDisplay value={row.verifiedAtUtc ?? row.createdDate} className="text-xs" />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت پرداخت‌ها و استرداد وجه"
        description="مشاهده تراکنش‌های درگاه پرداخت، سوابق استرداد و ثبت استرداد وجه با تأیید دو مرحله‌ای"
        crumbs={[{ label: "مدیریت پرداخت‌ها" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست تراکنش‌های پرداخت"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [
          r.orderNumber,
          r.gatewayName,
          r.gatewayReferenceId,
          r.trackingCode,
          r.authority,
        ]}
        toolbar={
          <SearchableSelect<string>
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { value: "all", label: "همه وضعیت‌ها" },
              ...Object.entries(PAYMENT_STATUS_META).map(([k, m]) => ({
                value: k,
                label: m.label,
              })),
            ]}
            className="w-44"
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
        actions={(row) => {
          const refundable =
            (row.status === PaymentStatus.Succeeded ||
              row.status === PaymentStatus.PartiallyRefunded) &&
            row.amount > row.refundedAmount;
          return (
            <div className="inline-flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setDetailTarget(row)}
                title="جزئیات پرداخت"
              >
                <Eye className="size-4" aria-hidden />
              </Button>
              {refundable ? (
                <Can controller="AdminPayments" action="Refund">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => openRefund(row)}
                  >
                    <RotateCcw className="size-4" aria-hidden />
                    استرداد
                  </Button>
                </Can>
              ) : null}
            </div>
          );
        }}
        empty={{
          icon: <CreditCard className="size-5" aria-hidden />,
          title: "تراکنشی یافت نشد",
          description: "هیچ تراکنش پرداختی با این فیلتر یافت نشد.",
        }}
      />

      {/* Payment Details */}
      <FormDialog
        open={detailTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
        title="جزئیات تراکنش پرداخت"
        size="lg"
      >
        {detailTarget ? (
          <div className="space-y-4 text-sm">
            <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-xs sm:grid-cols-2">
              <div>سفارش: {detailTarget.orderNumber || detailTarget.orderId}</div>
              <div>درگاه: {detailTarget.gatewayName}</div>
              <div>کد پیگیری: {detailTarget.trackingCode || "—"}</div>
              <div>مرجع درگاه: {detailTarget.gatewayReferenceId || "—"}</div>
              <div>کارت: <span dir="ltr">{detailTarget.maskedCardNumber || "—"}</span></div>
              <div>Authority: <span dir="ltr">{detailTarget.authority || "—"}</span></div>
              {detailTarget.failureReason ? (
                <div className="text-destructive sm:col-span-2">
                  خطا: {detailTarget.failureReason}
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">تاریخچه استردادها</h4>
              {detailTarget.refunds.length === 0 ? (
                <p className="text-xs text-muted-foreground">استردادی ثبت نشده است.</p>
              ) : (
                detailTarget.refunds.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-lg border p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium">{r.reason}</p>
                      <p className="text-muted-foreground">
                        مرجع: {r.gatewayRefundReference || "—"}
                      </p>
                    </div>
                    <div className="text-end">
                      <Badge variant={REFUND_STATUS_META[r.status]?.tone ?? "outline"}>
                        {REFUND_STATUS_META[r.status]?.label}
                      </Badge>
                      <p className="mt-1 font-bold tabular-nums">
                        {formatCurrency(r.amount, locale)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </FormDialog>

      {/* Refund Form */}
      <FormDialog
        open={refundTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRefundTarget(null);
        }}
        title="ثبت استرداد وجه"
        description={`سفارش ${refundTarget?.orderNumber ? `#${refundTarget.orderNumber}` : ""}`}
      >
        <form onSubmit={handleRefundForm} className="space-y-4">
          <FormAlert message={refundError} />
          <div className="space-y-1.5">
            <Label htmlFor="ref-amount">مبلغ استرداد *</Label>
            <Input
              id="ref-amount"
              type="number"
              min={1}
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ref-reason">دلیل استرداد *</Label>
            <textarea
              id="ref-reason"
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              maxLength={500}
              required
              className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>
              انصراف
            </Button>
            <Button type="submit" variant="destructive">
              ادامه و تأیید استرداد
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="تأیید قطعی استرداد وجه"
        description={`آیا از استرداد مبلغ ${formatCurrency(Number(refundAmount) || 0, locale)} برای این تراکنش اطمینان دارید؟ این عملیات غیرقابل بازگشت است.`}
        confirmLabel="تأیید و اجرای استرداد"
        onConfirm={async () => {
          try {
            await executeRefund();
          } catch (error) {
            setRefundError(errorText(error));
            throw error;
          }
        }}
      />
    </div>
  );
}
