import { Loader2, PackageCheck, Pencil, Plus, Trash2, Truck } from "lucide-react";
import { useCallback, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { SHIPMENT_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createShipment,
  createShippingMethod,
  deleteShippingMethod,
  getOrderShipments,
  listOrders,
  listShippingMethods,
  updateShipment,
  updateShippingMethod,
} from "@/services/commerce.service";
import {
  ShipmentStatus,
  type CreateShippingMethodDto,
  type ShipmentDto,
  type ShippingMethodDto,
} from "@/types/ecommerce";

const INITIAL_METHOD: CreateShippingMethodDto = {
  name: "",
  code: "",
  description: "",
  providerCode: "Manual",
  baseCost: 0,
  freeShippingThreshold: null,
  estimatedMinDays: 1,
  estimatedMaxDays: 3,
  maxWeightGrams: null,
  shippingZoneId: null,
  displayOrder: 0,
  isActive: true,
};

export function ShippingPage() {
  const { locale, formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const { allowed: canOrderShipments } = usePermission("AdminShipping", "GetOrderShipments");
  const { allowed: canListOrders } = usePermission("AdminOrders", "Get");

  const methodsData = useRemoteData("shipping-methods", listShippingMethods);
  const recentOrders = useRemoteData(
    canOrderShipments && canListOrders ? "shipping-orders-select" : null,
    (signal) => listOrders({ pageNumber: 1, pageSize: 50 }, signal),
  );

  // Method form
  const [methodOpen, setMethodOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<ShippingMethodDto | null>(null);
  const [methodForm, setMethodForm] = useState<CreateShippingMethodDto>(INITIAL_METHOD);
  const [methodSaving, setMethodSaving] = useState(false);
  const [methodError, setMethodError] = useState<string | null>(null);
  const [deleteMethodTarget, setDeleteMethodTarget] = useState<ShippingMethodDto | null>(null);

  // Order shipments
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [shipments, setShipments] = useState<ShipmentDto[] | undefined>(undefined);
  const [shipLoading, setShipLoading] = useState(false);

  const [shipFormOpen, setShipFormOpen] = useState(false);
  const [editingShip, setEditingShip] = useState<ShipmentDto | null>(null);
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

  const loadShipments = useCallback(
    async (orderId: string) => {
      if (!orderId) {
        setShipments(undefined);
        return;
      }
      setShipLoading(true);
      try {
        const res = await getOrderShipments(orderId);
        setShipments(res);
      } catch (err) {
        notifyError(err);
      } finally {
        setShipLoading(false);
      }
    },
    [notifyError],
  );

  function openCreateMethod() {
    setEditingMethod(null);
    setMethodForm(INITIAL_METHOD);
    setMethodError(null);
    setMethodOpen(true);
  }

  function openEditMethod(row: ShippingMethodDto) {
    setEditingMethod(row);
    setMethodForm({
      name: row.name,
      code: row.code,
      description: row.description ?? "",
      providerCode: row.providerCode,
      baseCost: row.baseCost,
      freeShippingThreshold: row.freeShippingThreshold ?? null,
      estimatedMinDays: row.estimatedMinDays,
      estimatedMaxDays: row.estimatedMaxDays,
      maxWeightGrams: row.maxWeightGrams ?? null,
      shippingZoneId: null,
      displayOrder: row.displayOrder,
      isActive: row.isActive,
    });
    setMethodError(null);
    setMethodOpen(true);
  }

  async function saveMethod(event: FormEvent) {
    event.preventDefault();
    if (!methodForm.name.trim() || !methodForm.code.trim()) {
      setMethodError("نام و کد روش ارسال الزامی است.");
      return;
    }
    setMethodSaving(true);
    setMethodError(null);
    try {
      const payload: CreateShippingMethodDto = {
        ...methodForm,
        name: methodForm.name.trim(),
        code: methodForm.code.trim(),
        description: methodForm.description?.trim() || null,
        providerCode: methodForm.providerCode.trim() || "Manual",
      };
      if (editingMethod) {
        await updateShippingMethod(editingMethod.id, payload);
        toast.success("روش ارسال ویرایش شد.");
      } else {
        await createShippingMethod(payload);
        toast.success("روش ارسال جدید ایجاد شد.");
      }
      setMethodOpen(false);
      methodsData.reload();
    } catch (error) {
      setMethodError(errorText(error));
    } finally {
      setMethodSaving(false);
    }
  }

  function openCreateShip() {
    setEditingShip(null);
    const firstMethod = methodsData.data?.[0];
    setShipMethodId(firstMethod?.id ?? "");
    setCarrierName(firstMethod?.name ?? "");
    setTrackingNumber("");
    setTrackingUrl("");
    setShipCost(String(firstMethod?.baseCost ?? 0));
    setShipNotes("");
    setShipFormOpen(true);
  }

  function openEditShip(s: ShipmentDto) {
    setEditingShip(s);
    setShipStatus(s.status);
    setTrackingNumber(s.trackingNumber ?? "");
    setTrackingUrl(s.trackingUrl ?? "");
    setShipLocation("");
    setShipDesc("");
    setShipNotes(s.notes ?? "");
    setShipFormOpen(true);
  }

  async function saveShipment(event: FormEvent) {
    event.preventDefault();
    if (!selectedOrderId) return;
    setShipSaving(true);
    try {
      if (editingShip) {
        await updateShipment(editingShip.id, {
          status: shipStatus,
          trackingNumber: trackingNumber.trim() || null,
          trackingUrl: trackingUrl.trim() || null,
          location: shipLocation.trim() || null,
          description: shipDesc.trim() || null,
          notes: shipNotes.trim() || null,
        });
        toast.success("مرسوله بروزرسانی شد.");
      } else {
        await createShipment({
          orderId: selectedOrderId,
          shippingMethodId: shipMethodId || null,
          carrierName: carrierName.trim(),
          trackingNumber: trackingNumber.trim() || null,
          trackingUrl: trackingUrl.trim() || null,
          shippingCost: Number(shipCost) || 0,
          notes: shipNotes.trim() || null,
        });
        toast.success("مرسوله ایجاد شد.");
      }
      setShipFormOpen(false);
      await loadShipments(selectedOrderId);
    } catch (error) {
      notifyError(error);
    } finally {
      setShipSaving(false);
    }
  }

  const methodColumns: DataTableColumn<ShippingMethodDto>[] = [
    {
      id: "name",
      header: "روش ارسال",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {row.code} ({row.providerCode})
          </p>
        </div>
      ),
    },
    {
      id: "cost",
      header: "هزینه پایه",
      cell: (row) => (
        <span className="font-semibold tabular-nums">
          {formatCurrency(row.baseCost, locale)}
        </span>
      ),
      sortValue: (row) => row.baseCost,
    },
    {
      id: "days",
      header: "زمان تحویل",
      cell: (row) => (
        <span className="text-xs">
          {formatNumber(row.estimatedMinDays)} تا {formatNumber(row.estimatedMaxDays)} روز
        </span>
      ),
    },
    {
      id: "free",
      header: "ارسال رایگان از",
      hideOnMobile: true,
      cell: (row) =>
        row.freeShippingThreshold != null
          ? formatCurrency(row.freeShippingThreshold, locale)
          : "—",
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
        title="مدیریت ارسال و مرسوله‌ها"
        description="پیکربندی روش‌های ارسال فروشگاه و مدیریت مرسوله‌ها و کدهای رهگیری سفارش‌ها"
        crumbs={[{ label: "مدیریت ارسال" }]}
      />

      <Tabs defaultValue="methods" className="space-y-4">
        <TabsList>
          <TabsTrigger value="methods">
            <Truck className="me-1.5 size-4" aria-hidden />
            روش‌های ارسال
          </TabsTrigger>
          {canOrderShipments ? (
            <TabsTrigger value="shipments">
              <PackageCheck className="me-1.5 size-4" aria-hidden />
              مرسوله‌های سفارش
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="methods">
          <DataTable
            columns={methodColumns}
            rows={methodsData.data}
            getRowId={(r) => r.id}
            caption="روش‌های ارسال"
            loading={methodsData.loading}
            failed={methodsData.failed}
            onRetry={methodsData.reload}
            searchText={(r) => [r.name, r.code, r.providerCode]}
            toolbar={
              <Can controller="AdminShipping" action="CreateMethod">
                <Button size="sm" onClick={openCreateMethod}>
                  <Plus className="size-4" aria-hidden />
                  افزودن روش ارسال
                </Button>
              </Can>
            }
            actions={(row) => (
              <div className="inline-flex items-center gap-1">
                <Can controller="AdminShipping" action="UpdateMethod">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEditMethod(row)}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                </Can>
                <Can controller="AdminShipping" action="DeleteMethod">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    onClick={() => setDeleteMethodTarget(row)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </Can>
              </div>
            )}
            empty={{
              icon: <Truck className="size-5" aria-hidden />,
              title: "روش ارسالی ثبت نشده است",
              description: "یک روش ارسال مانند پست پیشتاز یا پیک موتوری اضافه کنید.",
            }}
          />
        </TabsContent>

        {canOrderShipments ? (
          <TabsContent value="shipments" className="space-y-4">
            <div className="surface flex flex-wrap items-end gap-3 p-4">
              <div className="min-w-72 flex-1 space-y-1.5">
                <Label>انتخاب سفارش</Label>
                <SearchableSelect<string>
                  value={selectedOrderId || null}
                  onChange={(id) => {
                    setSelectedOrderId(id);
                    void loadShipments(id);
                  }}
                  options={(recentOrders.data?.items ?? []).map((o) => ({
                    value: o.id,
                    label: `#${o.orderNumber} — ${o.recipientName} (${o.city})`,
                  }))}
                  placeholder="سفارش مورد نظر را انتخاب کنید…"
                />
              </div>
              {selectedOrderId ? (
                <Can controller="AdminShipping" action="CreateShipment">
                  <Button type="button" onClick={openCreateShip}>
                    <Plus className="size-4" aria-hidden />
                    ایجاد مرسوله جدید
                  </Button>
                </Can>
              ) : null}
            </div>

            {selectedOrderId ? (
              <div className="space-y-3">
                {shipLoading ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    در حال بارگذاری مرسوله‌ها…
                  </p>
                ) : (shipments ?? []).length === 0 ? (
                  <p className="surface py-10 text-center text-sm text-muted-foreground">
                    مرسوله‌ای برای این سفارش ثبت نشده است.
                  </p>
                ) : (
                  (shipments ?? []).map((s) => {
                    const meta = SHIPMENT_STATUS_META[s.status];
                    return (
                      <div key={s.id} className="surface space-y-3 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Truck className="size-4 text-primary" aria-hidden />
                            <span className="font-semibold">{s.carrierName}</span>
                            <Badge variant={meta?.tone ?? "outline"}>{meta?.label}</Badge>
                          </div>
                          <Can controller="AdminShipping" action="UpdateShipment">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEditShip(s)}
                            >
                              بروزرسانی مرسوله
                            </Button>
                          </Can>
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                          <span>
                            کد رهگیری:{" "}
                            <strong className="font-mono" dir="ltr">
                              {s.trackingNumber || "—"}
                            </strong>
                          </span>
                          <span>هزینه ارسال: {formatCurrency(s.shippingCost, locale)}</span>
                          {s.shippedAtUtc ? (
                            <span>
                              تاریخ ارسال: <DateDisplay value={s.shippedAtUtc} />
                            </span>
                          ) : null}
                        </div>
                        {s.trackingHistory.length > 0 ? (
                          <div className="space-y-1 border-t pt-2">
                            {s.trackingHistory.map((tr) => (
                              <div
                                key={tr.id}
                                className="flex items-center justify-between text-xs"
                              >
                                <span>
                                  {SHIPMENT_STATUS_META[tr.status]?.label} — {tr.description}{" "}
                                  {tr.location ? `(${tr.location})` : ""}
                                </span>
                                <DateDisplay
                                  value={tr.occurredAtUtc}
                                  className="text-muted-foreground"
                                />
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            ) : null}
          </TabsContent>
        ) : null}
      </Tabs>

      {/* Shipping Method Dialog */}
      <FormDialog
        open={methodOpen}
        onOpenChange={(open) => {
          if (!methodSaving) setMethodOpen(open);
        }}
        title={editingMethod ? "ویرایش روش ارسال" : "افزودن روش ارسال"}
        size="lg"
      >
        <form onSubmit={(e) => void saveMethod(e)} className="space-y-4">
          <FormAlert message={methodError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان روش ارسال *</Label>
              <Input
                value={methodForm.name}
                onChange={(e) => setMethodForm((s) => ({ ...s, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>کد روش *</Label>
              <Input
                dir="ltr"
                value={methodForm.code}
                onChange={(e) => setMethodForm((s) => ({ ...s, code: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>کد ارائه‌دهنده</Label>
              <Input
                dir="ltr"
                value={methodForm.providerCode}
                onChange={(e) => setMethodForm((s) => ({ ...s, providerCode: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>هزینه پایه</Label>
              <Input
                type="number"
                min={0}
                value={methodForm.baseCost}
                onChange={(e) =>
                  setMethodForm((s) => ({ ...s, baseCost: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>آستانه ارسال رایگان</Label>
              <Input
                type="number"
                value={methodForm.freeShippingThreshold ?? ""}
                onChange={(e) =>
                  setMethodForm((s) => ({
                    ...s,
                    freeShippingThreshold: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>حداقل روز</Label>
                <Input
                  type="number"
                  min={0}
                  value={methodForm.estimatedMinDays}
                  onChange={(e) =>
                    setMethodForm((s) => ({
                      ...s,
                      estimatedMinDays: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>حداکثر روز</Label>
                <Input
                  type="number"
                  min={0}
                  value={methodForm.estimatedMaxDays}
                  onChange={(e) =>
                    setMethodForm((s) => ({
                      ...s,
                      estimatedMaxDays: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>حداکثر وزن (گرم)</Label>
              <Input
                type="number"
                value={methodForm.maxWeightGrams ?? ""}
                onChange={(e) =>
                  setMethodForm((s) => ({
                    ...s,
                    maxWeightGrams: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                value={methodForm.displayOrder}
                onChange={(e) =>
                  setMethodForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>توضیحات</Label>
              <Input
                value={methodForm.description ?? ""}
                onChange={(e) => setMethodForm((s) => ({ ...s, description: e.target.value }))}
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={methodForm.isActive}
                onCheckedChange={(v) => setMethodForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setMethodOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={methodSaving}>
              {methodSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Shipment Create/Update Dialog */}
      <FormDialog
        open={shipFormOpen}
        onOpenChange={(open) => {
          if (!shipSaving) setShipFormOpen(open);
        }}
        title={editingShip ? "بروزرسانی وضعیت مرسوله" : "ایجاد مرسوله جدید"}
      >
        <form onSubmit={(e) => void saveShipment(e)} className="space-y-4">
          {!editingShip ? (
            <>
              <div className="space-y-1.5">
                <Label>روش ارسال</Label>
                <SearchableSelect<string>
                  value={shipMethodId || null}
                  onChange={(id) => {
                    setShipMethodId(id);
                    const m = methodsData.data?.find((x) => x.id === id);
                    if (m) setCarrierName(m.name);
                  }}
                  options={(methodsData.data ?? []).map((m) => ({
                    value: m.id,
                    label: m.name,
                  }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>نام حامل / شرکت پست *</Label>
                <Input
                  value={carrierName}
                  onChange={(e) => setCarrierName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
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
              <div className="space-y-1.5">
                <Label>وضعیت جدید</Label>
                <SearchableSelect<number>
                  value={shipStatus}
                  onChange={(v) => setShipStatus(v as ShipmentStatus)}
                  options={Object.entries(SHIPMENT_STATUS_META).map(([k, m]) => ({
                    value: Number(k),
                    label: m.label,
                  }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>موقعیت فعلی</Label>
                <Input value={shipLocation} onChange={(e) => setShipLocation(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>توضیح رویداد</Label>
                <Input value={shipDesc} onChange={(e) => setShipDesc(e.target.value)} />
              </div>
            </>
          )}
          <div className="space-y-1.5">
            <Label>کد رهگیری</Label>
            <Input
              dir="ltr"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>لینک پیگیری</Label>
            <Input
              dir="ltr"
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>یادداشت</Label>
            <Input value={shipNotes} onChange={(e) => setShipNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setShipFormOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={shipSaving}>
              {shipSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteMethodTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteMethodTarget(null);
        }}
        title="حذف روش ارسال"
        description={`آیا از حذف روش ارسال «${deleteMethodTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteMethodTarget) return;
          await deleteShippingMethod(deleteMethodTarget.id);
          toast.success("روش ارسال حذف شد.");
          setDeleteMethodTarget(null);
          methodsData.reload();
        }}
      />
    </div>
  );
}
