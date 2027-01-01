import {
  AlertTriangle,
  ArrowUpDown,
  History,
  PackageCheck,
  RefreshCw,
  Warehouse,
} from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { INVENTORY_TX_LABELS } from "@/lib/constants/ecommerce-labels";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  adjustInventory,
  listInventory,
  listInventoryTransactions,
  releaseExpiredReservations,
} from "@/services/commerce.service";
import {
  InventoryTransactionType,
  type InventoryDto,
  type InventoryTransactionDto,
} from "@/types/ecommerce";

export function InventoryPage() {
  const { formatNumber } = useI18n();
  const { errorText } = useApiError();

  const { allowed: canTransactions } = usePermission("AdminInventory", "GetTransactions");
  const { allowed: canAdjust } = usePermission("AdminInventory", "Adjust");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [txPage, setTxPage] = useState(1);
  const [txProductFilter, setTxProductFilter] = useState<string>("");

  const inventoryData = useRemoteData(
    `inventory:${page}:${debouncedSearch}:${lowStockOnly}`,
    (signal) =>
      listInventory(
        { page, pageSize: 20, search: debouncedSearch || undefined, lowStockOnly },
        signal,
      ),
  );

  const txData = useRemoteData(
    canTransactions ? `inventory-tx:${txPage}:${txProductFilter}` : null,
    (signal) =>
      listInventoryTransactions(
        { page: txPage, pageSize: 20, productId: txProductFilter || undefined },
        signal,
      ),
  );

  // Adjust modal + explicit confirmation step
  const [adjustTarget, setAdjustTarget] = useState<InventoryDto | null>(null);
  const [txType, setTxType] = useState<InventoryTransactionType>(
    InventoryTransactionType.ManualIncrease,
  );
  const [deltaText, setDeltaText] = useState("1");
  const [thresholdText, setThresholdText] = useState("");
  const [locationText, setLocationText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [confirmAdjustOpen, setConfirmAdjustOpen] = useState(false);

  const [releaseOpen, setReleaseOpen] = useState(false);

  function openAdjust(row: InventoryDto) {
    setAdjustTarget(row);
    setTxType(InventoryTransactionType.ManualIncrease);
    setDeltaText("1");
    setThresholdText(String(row.minimumStockThreshold));
    setLocationText(row.warehouseLocation ?? "");
    setNoteText("");
    setAdjustError(null);
  }

  function handleAdjustFormSubmit(event: FormEvent) {
    event.preventDefault();
    const delta = Number(deltaText);
    if (!Number.isInteger(delta) || delta === 0) {
      setAdjustError("مقدار تغییر موجودی باید عدد صحیح غیرصفر باشد.");
      return;
    }
    setAdjustError(null);
    setConfirmAdjustOpen(true);
  }

  async function executeAdjust() {
    if (!adjustTarget) return;
    const rawDelta = Math.abs(Number(deltaText));
    const signedDelta =
      txType === InventoryTransactionType.ManualDecrease ? -rawDelta : rawDelta;

    await adjustInventory({
      productId: adjustTarget.productId,
      productVariantId: adjustTarget.productVariantId ?? null,
      transactionType: txType,
      quantityDelta: signedDelta,
      minimumStockThreshold: thresholdText.trim() ? Number(thresholdText) : null,
      warehouseLocation: locationText.trim() || null,
      note: noteText.trim() || null,
    });
    toast.success("موجودی انبار با موفقیت اصلاح شد.");
    setAdjustTarget(null);
    inventoryData.reload();
    if (canTransactions) txData.reload();
  }

  async function handleReleaseExpired() {
    const res = await releaseExpiredReservations();
    toast.success(`${formatNumber(res.releasedOrdersCount)} سفارش رزرو منقضی آزادسازی شد.`);
    inventoryData.reload();
    if (canTransactions) txData.reload();
  }

  const inventoryColumns: DataTableColumn<InventoryDto>[] = [
    {
      id: "product",
      header: "محصول / تنوع",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">
            {row.productName}
            {row.variantName ? ` (${row.variantName})` : ""}
          </p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {row.sku}
          </p>
        </div>
      ),
      sortValue: (row) => row.productName,
    },
    {
      id: "available",
      header: "موجودی قابل فروش",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-bold tabular-nums">{formatNumber(row.availableQuantity)}</span>
          {row.isLowStock ? (
            <Badge variant="warning">
              <AlertTriangle className="me-1 size-3" aria-hidden />
              کمبود
            </Badge>
          ) : null}
        </div>
      ),
      sortValue: (row) => row.availableQuantity,
    },
    {
      id: "reserved",
      header: "رزرو شده",
      cell: (row) => <span className="tabular-nums">{formatNumber(row.reservedQuantity)}</span>,
      sortValue: (row) => row.reservedQuantity,
    },
    {
      id: "threshold",
      header: "حداقل آستانه",
      hideOnMobile: true,
      cell: (row) => (
        <span className="tabular-nums text-muted-foreground">
          {formatNumber(row.minimumStockThreshold)}
        </span>
      ),
    },
    {
      id: "warehouse",
      header: "موقعیت انبار",
      hideOnMobile: true,
      cell: (row) => row.warehouseLocation || "—",
    },
  ];

  const txColumns: DataTableColumn<InventoryTransactionDto>[] = [
    {
      id: "type",
      header: "نوع تراکنش",
      cell: (row) => (
        <Badge variant="secondary">
          {INVENTORY_TX_LABELS[row.transactionType] ?? row.transactionType}
        </Badge>
      ),
    },
    {
      id: "delta",
      header: "تغییر",
      cell: (row) => (
        <span
          dir="ltr"
          className={
            row.quantityDelta >= 0
              ? "font-bold tabular-nums text-success"
              : "font-bold tabular-nums text-destructive"
          }
        >
          {row.quantityDelta > 0 ? `+${row.quantityDelta}` : row.quantityDelta}
        </span>
      ),
    },
    {
      id: "beforeAfter",
      header: "قبل ← بعد",
      cell: (row) => (
        <span className="tabular-nums text-xs">
          {formatNumber(row.availableBefore)} ← {formatNumber(row.availableAfter)}
        </span>
      ),
    },
    {
      id: "note",
      header: "توضیحات / مرجع",
      cell: (row) => (
        <div className="text-xs">
          <p>{row.note || "—"}</p>
          {row.referenceType ? (
            <p className="text-muted-foreground">
              {row.referenceType} {row.referenceId ? `#${row.referenceId.slice(0, 8)}` : ""}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "date",
      header: "تاریخ",
      cell: (row) => <DateDisplay value={row.createdDate} className="text-xs" />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت موجودی انبار"
        description="پایش موجودی قابل فروش، رزرو سفارش‌ها، اصلاح موجودی و گزارش گردش انبار"
        crumbs={[{ label: "موجودی انبار" }]}
        actions={
          <Can controller="AdminInventory" action="ReleaseExpired">
            <Button variant="outline" onClick={() => setReleaseOpen(true)}>
              <RefreshCw className="size-4" aria-hidden />
              آزادسازی رزروهای منقضی
            </Button>
          </Can>
        }
      />

      <Tabs defaultValue="stock" className="space-y-4">
        <TabsList>
          <TabsTrigger value="stock">
            <Warehouse className="me-1.5 size-4" aria-hidden />
            موجودی کالاها
          </TabsTrigger>
          {canTransactions ? (
            <TabsTrigger value="transactions">
              <History className="me-1.5 size-4" aria-hidden />
              گردش انبار
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="stock">
          <DataTable
            columns={inventoryColumns}
            rows={inventoryData.data?.items}
            getRowId={(r) => r.id}
            caption="فهرست موجودی انبار"
            loading={inventoryData.loading}
            failed={inventoryData.failed}
            onRetry={inventoryData.reload}
            serverSearch={{
              value: search,
              onChange: (val) => {
                setSearch(val);
                setPage(1);
              },
            }}
            serverPagination={
              inventoryData.data
                ? {
                    page: inventoryData.data.pageNumber,
                    pageSize: inventoryData.data.pageSize,
                    total: inventoryData.data.totalCount,
                    onPageChange: setPage,
                  }
                : undefined
            }
            toolbar={
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={lowStockOnly}
                  onCheckedChange={(v) => {
                    setLowStockOnly(Boolean(v));
                    setPage(1);
                  }}
                />
                فقط کالاهای رو به اتمام
              </label>
            }
            actions={(row) => (
              <div className="inline-flex items-center gap-1">
                {canAdjust ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => openAdjust(row)}
                  >
                    <ArrowUpDown className="size-4 text-primary" aria-hidden />
                    اصلاح موجودی
                  </Button>
                ) : null}
                {canTransactions ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTxProductFilter(row.productId);
                      setTxPage(1);
                    }}
                  >
                    گردش
                  </Button>
                ) : null}
              </div>
            )}
            empty={{
              icon: <PackageCheck className="size-5" aria-hidden />,
              title: "رکورد موجودی یافت نشد",
              description: "محصولی با این فیلتر در انبار ثبت نشده است.",
            }}
          />
        </TabsContent>

        {canTransactions ? (
          <TabsContent value="transactions">
            <DataTable
              columns={txColumns}
              rows={txData.data?.items}
              getRowId={(r) => r.id}
              caption="گردش انبار"
              loading={txData.loading}
              failed={txData.failed}
              onRetry={txData.reload}
              toolbar={
                txProductFilter ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTxProductFilter("");
                      setTxPage(1);
                    }}
                  >
                    حذف فیلتر محصول
                  </Button>
                ) : undefined
              }
              serverPagination={
                txData.data
                  ? {
                      page: txData.data.pageNumber,
                      pageSize: txData.data.pageSize,
                      total: txData.data.totalCount,
                      onPageChange: setTxPage,
                    }
                  : undefined
              }
              empty={{
                icon: <History className="size-5" aria-hidden />,
                title: "تراکنش انباری ثبت نشده است",
                description: "هنوز تغییری در موجودی انبار ثبت نشده است.",
              }}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      {/* Adjust Stock Form */}
      <FormDialog
        open={adjustTarget !== null}
        onOpenChange={(open) => {
          if (!open) setAdjustTarget(null);
        }}
        title={`اصلاح موجودی «${adjustTarget?.productName ?? ""}»`}
        description={`موجودی فعلی: ${formatNumber(adjustTarget?.availableQuantity ?? 0)} | رزرو: ${formatNumber(adjustTarget?.reservedQuantity ?? 0)}`}
      >
        <form onSubmit={handleAdjustFormSubmit} className="space-y-4">
          <FormAlert message={adjustError} />
          <div className="space-y-1.5">
            <Label>نوع عملیات</Label>
            <SearchableSelect<number>
              value={txType}
              onChange={(v) => setTxType(v as InventoryTransactionType)}
              options={[
                { value: InventoryTransactionType.PurchaseRestock, label: "شارژ / خرید جدید (+)" },
                { value: InventoryTransactionType.ManualIncrease, label: "افزایش دستی (+)" },
                { value: InventoryTransactionType.ManualDecrease, label: "کاهش دستی (-)" },
              ]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inv-delta">تعداد تغییر (مثبت) *</Label>
              <Input
                id="inv-delta"
                type="number"
                min={1}
                value={deltaText}
                onChange={(e) => setDeltaText(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-threshold">حداقل آستانه هشدار</Label>
              <Input
                id="inv-threshold"
                type="number"
                min={0}
                value={thresholdText}
                onChange={(e) => setThresholdText(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-loc">موقعیت قفسه / انبار</Label>
            <Input
              id="inv-loc"
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
              maxLength={100}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="inv-note">علت و توضیحات</Label>
            <Input
              id="inv-note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
              انصراف
            </Button>
            <Button type="submit">ادامه و تأیید</Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={confirmAdjustOpen}
        onOpenChange={setConfirmAdjustOpen}
        title="تأیید نهایی اصلاح موجودی"
        description={`آیا از ${txType === InventoryTransactionType.ManualDecrease ? "کاهش" : "افزایش"} ${formatNumber(Math.abs(Number(deltaText) || 0))} عدد برای «${adjustTarget?.productName ?? ""}» اطمینان دارید؟`}
        confirmLabel="ثبت اصلاح موجودی"
        variant={txType === InventoryTransactionType.ManualDecrease ? "destructive" : "default"}
        onConfirm={async () => {
          try {
            await executeAdjust();
          } catch (error) {
            setAdjustError(errorText(error));
            throw error;
          }
        }}
      />

      <ConfirmDialog
        open={releaseOpen}
        onOpenChange={setReleaseOpen}
        title="آزادسازی رزروهای منقضی"
        description="موجودی کالاهایی که مهلت پرداخت سفارش آن‌ها به پایان رسیده است به موجودی قابل فروش بازگردانده شود؟"
        confirmLabel="آزادسازی رزروها"
        variant="default"
        onConfirm={handleReleaseExpired}
      />
    </div>
  );
}
