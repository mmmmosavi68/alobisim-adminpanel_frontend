import { Loader2, MapPin, Package, Plus, Truck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DateDisplay } from "@/components/shared/date-display";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_PAYMENT_STATUS_META,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  SHIPMENT_STATUS_META,
} from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createShipment,
  getOrderById,
  listShippingMethods,
  updateOrderStatus,
  updateShipment,
} from "@/services/commerce.service";
import {
  OrderStatus,
  ShipmentStatus,
  type OrderDetailsDto,
  type ShipmentDto,
  type ShippingMethodDto,
} from "@/types/ecommerce";

export function OrderDetailsDialog({
  open,
  onOpenChange,
  orderId,
  onUpdated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string | null;
  onUpdated: () => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="جزئیات سفارش"
      size="2xl"
    >
      {open && orderId ? (
        <OrderDetailsBody key={orderId} orderId={orderId} onUpdated={onUpdated} />
      ) : null}
    </FormDialog>
  );
}

function OrderDetailsBody({
  orderId,
  onUpdated,
}: {
  orderId: string;
  onUpdated: () => void;
}) {
  const { locale, formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const { allowed: canShippingMethods } = usePermission("AdminShipping", "GetMethods");

  const [detail, setDetail] = useState<OrderDetailsDto | null>(null);
  const [methods, setMethods] = useState<ShippingMethodDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Status update
  const [nextStatus, setNextStatus] = useState<OrderStatus | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Shipment creation / update
  const [shipmentFormOpen, setShipmentFormOpen] = useState(false);
  const [editingShipment, setEditingShipment] = useState<ShipmentDto | null>(null);
  const [shipMethodId, setShipMethodId] = useState("");
  const [carrierName, setCarrierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [shipCost, setShipCost] = useState("0");
  const [shipStatus, setShipStatus] = useState<ShipmentStatus>(ShipmentStatus.Pending);
  const [shipLocation, setShipLocation] = useState("");
  const [shipDesc, setShipDesc] = useState("");
  const [shipNotes, setShipNotes] = useState("");
  const [shipSaving, setShipSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [ord, m] = await Promise.all([
        getOrderById(orderId),
        canShippingMethods ? listShippingMethods() : Promise.resolve([]),
      ]);
      setDetail(ord);
      setMethods(m);
      setAdminNotes(ord.adminNotes ?? "");
      const allowedNext = ALLOWED_ORDER_TRANSITIONS[ord.status] ?? [];
      setNextStatus(allowedNext[0] ?? null);
    } catch (error) {
      notifyError(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getOrderById(orderId, controller.signal),
      canShippingMethods ? listShippingMethods(controller.signal) : Promise.resolve([]),
    ])
      .then(([ord, m]) => {
        if (controller.signal.aborted) return;
        setDetail(ord);
        setMethods(m);
        setAdminNotes(ord.adminNotes ?? "");
        const allowedNext = ALLOWED_ORDER_TRANSITIONS[ord.status] ?? [];
        setNextStatus(allowedNext[0] ?? null);
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        notifyError(error);
        setLoading(false);
      });
    return () => controller.abort();
  }, [orderId, canShippingMethods, notifyError]);

  async function handleStatusSubmit(event: FormEvent) {
    event.preventDefault();
    if (!detail || !nextStatus) return;
    setStatusSaving(true);
    setStatusError(null);
    try {
      await updateOrderStatus(detail.id, {
        status: nextStatus,
        note: statusNote.trim() || null,
        adminNotes: adminNotes.trim() || null,
      });
      toast.success("وضعیت سفارش بروزرسانی شد.");
      setStatusNote("");
      await load();
      onUpdated();
    } catch (error) {
      setStatusError(errorText(error));
    } finally {
      setStatusSaving(false);
    }
  }

  function openCreateShipment() {
    setEditingShipment(null);
    setShipMethodId(methods[0]?.id ?? "");
    setCarrierName(methods[0]?.name ?? "پست پیشتاز");
    setTrackingNumber("");
    setTrackingUrl("");
    setShipCost(String(detail?.shippingCost ?? 0));
    setShipNotes("");
    setShipmentFormOpen(true);
  }

  function openEditShipment(s: ShipmentDto) {
    setEditingShipment(s);
    setShipStatus(s.status);
    setTrackingNumber(s.trackingNumber ?? "");
    setTrackingUrl(s.trackingUrl ?? "");
    setShipLocation("");
    setShipDesc("");
    setShipNotes(s.notes ?? "");
    setShipmentFormOpen(true);
  }

  async function handleShipmentSubmit(event: FormEvent) {
    event.preventDefault();
    if (!detail) return;
    setShipSaving(true);
    try {
      if (editingShipment) {
        await updateShipment(editingShipment.id, {
          status: shipStatus,
          trackingNumber: trackingNumber.trim() || null,
          trackingUrl: trackingUrl.trim() || null,
          location: shipLocation.trim() || null,
          description: shipDesc.trim() || null,
          notes: shipNotes.trim() || null,
        });
        toast.success("وضعیت مرسوله بروزرسانی شد.");
      } else {
        await createShipment({
          orderId: detail.id,
          shippingMethodId: shipMethodId || null,
          carrierName: carrierName.trim() || "پست",
          trackingNumber: trackingNumber.trim() || null,
          trackingUrl: trackingUrl.trim() || null,
          shippingCost: Number(shipCost) || 0,
          notes: shipNotes.trim() || null,
        });
        toast.success("مرسوله جدید ثبت شد.");
      }
      setShipmentFormOpen(false);
      await load();
      onUpdated();
    } catch (error) {
      notifyError(error);
    } finally {
      setShipSaving(false);
    }
  }

  if (loading || !detail) {
    return (
      <div className="space-y-3 py-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const orderMeta = ORDER_STATUS_META[detail.status];
  const payMeta = ORDER_PAYMENT_STATUS_META[detail.paymentStatus];
  const allowedNext = ALLOWED_ORDER_TRANSITIONS[detail.status] ?? [];
  const currencyUnit = detail.currency === "IRT" ? "تومان" : "ریال";

  return (
    <div className="space-y-4">
      {/* Header summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-base font-bold" dir="ltr">
              #{detail.orderNumber}
            </span>
            <Badge variant={orderMeta?.tone ?? "outline"}>{orderMeta?.label}</Badge>
            <Badge variant={payMeta?.tone ?? "outline"}>{payMeta?.label}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            تاریخ ثبت: <DateDisplay value={detail.createdDate} />
          </p>
        </div>
        <div className="text-end text-sm">
          <p className="text-xs text-muted-foreground">مبلغ قابل پرداخت</p>
          <p className="text-lg font-bold tabular-nums text-primary">
            {formatCurrency(detail.payableAmount, locale, currencyUnit)}
          </p>
        </div>
      </div>

      <Tabs defaultValue="items" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="items">اقلام سفارش ({formatNumber(detail.items.length)})</TabsTrigger>
          <TabsTrigger value="customer">گیرنده و نشانی</TabsTrigger>
          <TabsTrigger value="payments">پرداخت‌ها ({formatNumber(detail.payments.length)})</TabsTrigger>
          <TabsTrigger value="shipments">مرسوله‌ها ({formatNumber(detail.shipments.length)})</TabsTrigger>
          <TabsTrigger value="history">تاریخچه وضعیت</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="space-y-3">
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs">
                <tr>
                  <th className="p-2.5 text-start">کالا</th>
                  <th className="p-2.5 text-center">تعداد</th>
                  <th className="p-2.5 text-end">قیمت واحد</th>
                  <th className="p-2.5 text-end">جمع</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {detail.items.map((item) => (
                  <tr key={item.id}>
                    <td className="p-2.5">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.variantName ? `${item.variantName} | ` : ""}
                        <span className="font-mono" dir="ltr">
                          {item.sku}
                        </span>
                      </p>
                    </td>
                    <td className="p-2.5 text-center tabular-nums">
                      {formatNumber(item.quantity)}
                    </td>
                    <td className="p-2.5 text-end tabular-nums">
                      {formatCurrency(item.unitPrice, locale, currencyUnit)}
                    </td>
                    <td className="p-2.5 text-end font-semibold tabular-nums">
                      {formatCurrency(item.lineTotal, locale, currencyUnit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-2 rounded-lg border bg-muted/20 p-3 text-xs sm:grid-cols-4">
            <div>جمع کل کالاها: {formatCurrency(detail.subtotalAmount, locale, currencyUnit)}</div>
            <div>تخفیف: {formatCurrency(detail.discountAmount, locale, currencyUnit)}</div>
            <div>هزینه ارسال: {formatCurrency(detail.shippingCost, locale, currencyUnit)}</div>
            <div className="font-bold">
              مبلغ نهایی: {formatCurrency(detail.payableAmount, locale, currencyUnit)}
            </div>
          </div>

          {/* Valid State Transition Form */}
          <Can controller="AdminOrders" action="UpdateStatus">
            <form
              onSubmit={(e) => void handleStatusSubmit(e)}
              className="space-y-3 rounded-xl border p-4"
            >
              <h4 className="text-sm font-semibold">تغییر وضعیت سفارش</h4>
              <FormAlert message={statusError} />
              {allowedNext.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  این سفارش در وضعیت نهایی قرار دارد و تغییر وضعیت مجاز دیگری ندارد.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>وضعیت جدید مجاز</Label>
                    <SearchableSelect<number>
                      value={nextStatus}
                      onChange={(v) => setNextStatus(v as OrderStatus)}
                      options={allowedNext.map((s) => ({
                        value: s,
                        label: ORDER_STATUS_META[s]?.label ?? String(s),
                      }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>توضیح تغییر وضعیت (نمایش در تاریخچه)</Label>
                    <Input
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="مثلاً: بسته تحویل پست شد"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>یادداشت داخلی ادمین</Label>
                    <Input
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <Button type="submit" disabled={statusSaving || !nextStatus}>
                      {statusSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                      ثبت تغییر وضعیت
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </Can>
        </TabsContent>

        <TabsContent value="customer" className="space-y-3 text-sm">
          <div className="rounded-xl border p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <MapPin className="size-4 text-primary" aria-hidden />
              {detail.recipientName} —{" "}
              <span dir="ltr" className="font-mono">
                {detail.recipientMobile}
              </span>
            </div>
            <p className="text-muted-foreground">
              {detail.province}، {detail.city}، {detail.addressDetails}
              {detail.buildingNumber ? `، پلاک ${detail.buildingNumber}` : ""}
              {detail.unitNumber ? `، واحد ${detail.unitNumber}` : ""}
            </p>
            <p className="text-xs text-muted-foreground">
              کد پستی: <span className="font-mono" dir="ltr">{detail.postalCode}</span> | روش ارسال:{" "}
              {detail.shippingMethodName || "—"}
            </p>
            {detail.customerNotes ? (
              <p className="rounded-lg bg-muted/40 p-2.5 text-xs">
                یادداشت مشتری: {detail.customerNotes}
              </p>
            ) : null}
          </div>
        </TabsContent>

        <TabsContent value="payments" className="space-y-2">
          {detail.payments.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              تراکنش پرداختی ثبت نشده است.
            </p>
          ) : (
            detail.payments.map((p) => {
              const meta = PAYMENT_STATUS_META[p.status];
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">درگاه: {p.gatewayName}</p>
                    <p className="font-mono text-muted-foreground" dir="ltr">
                      Ref: {p.gatewayReferenceId || p.trackingCode || p.authority || "—"}
                    </p>
                  </div>
                  <div className="text-end">
                    <Badge variant={meta?.tone ?? "outline"}>{meta?.label}</Badge>
                    <p className="mt-1 font-bold tabular-nums">
                      {formatCurrency(p.amount, locale, currencyUnit)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="shipments" className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">مرسوله‌های ثبت‌شده</span>
            <Can controller="AdminShipping" action="CreateShipment">
              <Button type="button" size="sm" onClick={openCreateShipment}>
                <Plus className="size-4" aria-hidden />
                ثبت مرسوله
              </Button>
            </Can>
          </div>

          {shipmentFormOpen ? (
            <form
              onSubmit={(e) => void handleShipmentSubmit(e)}
              className="grid gap-3 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2"
            >
              {!editingShipment ? (
                <>
                  <div className="space-y-1">
                    <Label>روش ارسال</Label>
                    <SearchableSelect<string>
                      value={shipMethodId || null}
                      onChange={(id) => {
                        setShipMethodId(id);
                        const m = methods.find((x) => x.id === id);
                        if (m) setCarrierName(m.name);
                      }}
                      options={methods.map((m) => ({ value: m.id, label: m.name }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>نام شرکت حمل / پیک *</Label>
                    <Input
                      value={carrierName}
                      onChange={(e) => setCarrierName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>هزینه ارسال</Label>
                    <Input
                      type="number"
                      min={0}
                      value={shipCost}
                      onChange={(e) => setShipCost(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <Label>وضعیت مرسوله</Label>
                    <SearchableSelect<number>
                      value={shipStatus}
                      onChange={(v) => setShipStatus(v as ShipmentStatus)}
                      options={Object.entries(SHIPMENT_STATUS_META).map(([k, m]) => ({
                        value: Number(k),
                        label: m.label,
                      }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>موقعیت فعلی</Label>
                    <Input
                      value={shipLocation}
                      onChange={(e) => setShipLocation(e.target.value)}
                      placeholder="مرکز مبادلات تهران"
                    />
                  </div>
                </>
              )}
              <div className="space-y-1">
                <Label>کد رهگیری مرسوله</Label>
                <Input
                  dir="ltr"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>لینک پیگیری</Label>
                <Input
                  dir="ltr"
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                />
              </div>
              {editingShipment ? (
                <div className="space-y-1 sm:col-span-2">
                  <Label>توضیح رهگیری</Label>
                  <Input
                    value={shipDesc}
                    onChange={(e) => setShipDesc(e.target.value)}
                  />
                </div>
              ) : null}
              <div className="space-y-1 sm:col-span-2">
                <Label>یادداشت</Label>
                <Input value={shipNotes} onChange={(e) => setShipNotes(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShipmentFormOpen(false)}
                >
                  انصراف
                </Button>
                <Button type="submit" size="sm" disabled={shipSaving}>
                  {shipSaving ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
                  ذخیره مرسوله
                </Button>
              </div>
            </form>
          ) : null}

          {detail.shipments.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              مرسوله‌ای برای این سفارش ثبت نشده است.
            </p>
          ) : (
            detail.shipments.map((s) => {
              const sMeta = SHIPMENT_STATUS_META[s.status];
              return (
                <div key={s.id} className="space-y-2 rounded-lg border p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Truck className="size-4 text-primary" aria-hidden />
                      <span className="font-semibold">{s.carrierName}</span>
                      <Badge variant={sMeta?.tone ?? "outline"}>{sMeta?.label}</Badge>
                    </div>
                    <Can controller="AdminShipping" action="UpdateShipment">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditShipment(s)}
                      >
                        بروزرسانی وضعیت
                      </Button>
                    </Can>
                  </div>
                  {s.trackingNumber ? (
                    <p className="font-mono text-muted-foreground" dir="ltr">
                      Tracking: {s.trackingNumber}
                    </p>
                  ) : null}
                </div>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-2">
          {detail.statusHistory.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              تاریخچه‌ای ثبت نشده است.
            </p>
          ) : (
            detail.statusHistory.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Package className="size-4 text-primary" aria-hidden />
                  <span>
                    {h.fromStatus ? `${ORDER_STATUS_META[h.fromStatus]?.label} ← ` : ""}
                    <strong>{ORDER_STATUS_META[h.toStatus]?.label}</strong>
                  </span>
                  {h.note ? <span className="text-muted-foreground">({h.note})</span> : null}
                </div>
                <DateDisplay value={h.createdDate} className="text-muted-foreground" />
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
