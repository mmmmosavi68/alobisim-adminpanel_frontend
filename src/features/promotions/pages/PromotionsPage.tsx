import { Loader2, Pencil, Percent, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { ImageUploadField } from "@/components/shared/image-upload-field";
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
import {
  DISCOUNT_TARGET_LABELS,
  DISCOUNT_TYPE_LABELS,
} from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listCategories, listProducts } from "@/services/catalog.service";
import {
  createDiscount,
  createPromotion,
  deleteDiscount,
  deletePromotion,
  listCoupons,
  listDiscounts,
  listPromotions,
  updateDiscount,
  updatePromotion,
} from "@/services/commerce.service";
import {
  DiscountTargetType,
  DiscountType,
  type CreateDiscountDto,
  type CreatePromotionDto,
  type DiscountDto,
  type PromotionDto,
} from "@/types/ecommerce";

const INITIAL_PROMO: CreatePromotionDto = {
  title: "",
  slug: "",
  description: "",
  badgeText: "",
  bannerImageUrl: "",
  discountId: null,
  couponId: null,
  startsAtUtc: null,
  endsAtUtc: null,
  displayOrder: 0,
  isActive: true,
};

const INITIAL_DISCOUNT: CreateDiscountDto = {
  title: "",
  description: "",
  discountType: DiscountType.Percentage,
  discountValue: 10,
  targetType: DiscountTargetType.SpecificProducts,
  targetProductId: null,
  targetCategoryId: null,
  startsAtUtc: null,
  endsAtUtc: null,
  maximumDiscountAmount: null,
  priority: 0,
  isActive: true,
};

export function PromotionsPage() {
  const { locale, formatNumber } = useI18n();
  const { errorText } = useApiError();

  const { allowed: canPromos } = usePermission("AdminPromotions", "GetPromotions");
  const { allowed: canDiscounts } = usePermission("AdminPromotions", "GetDiscounts");
  const { allowed: canCategories } = usePermission("AdminCategories", "Get");
  const { allowed: canProducts } = usePermission("AdminProducts", "Get");
  const { allowed: canCoupons } = usePermission("AdminCoupons", "Get");

  const [promoPage, setPromoPage] = useState(1);
  const [discPage, setDiscPage] = useState(1);

  const promosData = useRemoteData(
    canPromos ? `promotions:${promoPage}` : null,
    (signal) => listPromotions({ page: promoPage, pageSize: 20 }, signal),
  );
  const discountsData = useRemoteData(
    canDiscounts ? `discounts:${discPage}` : null,
    (signal) => listDiscounts({ page: discPage, pageSize: 20 }, signal),
  );
  const categoriesData = useRemoteData(
    canCategories ? "promos-cats" : null,
    listCategories,
  );
  const productsData = useRemoteData(
    canProducts ? "promos-prods" : null,
    (signal) => listProducts({ pageNumber: 1, pageSize: 100 }, signal),
  );
  const couponsData = useRemoteData(
    canCoupons ? "promos-coupons" : null,
    (signal) => listCoupons({ page: 1, pageSize: 100 }, signal),
  );

  // Promotion form state
  const [promoOpen, setPromoOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromotionDto | null>(null);
  const [promoForm, setPromoForm] = useState<CreatePromotionDto>(INITIAL_PROMO);
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [deletePromoTarget, setDeletePromoTarget] = useState<PromotionDto | null>(null);

  // Discount form state
  const [discOpen, setDiscOpen] = useState(false);
  const [editingDisc, setEditingDisc] = useState<DiscountDto | null>(null);
  const [discForm, setDiscForm] = useState<CreateDiscountDto>(INITIAL_DISCOUNT);
  const [discSaving, setDiscSaving] = useState(false);
  const [discError, setDiscError] = useState<string | null>(null);
  const [deleteDiscTarget, setDeleteDiscTarget] = useState<DiscountDto | null>(null);

  function openCreatePromo() {
    setEditingPromo(null);
    setPromoForm(INITIAL_PROMO);
    setPromoError(null);
    setPromoOpen(true);
  }

  function openEditPromo(row: PromotionDto) {
    setEditingPromo(row);
    setPromoForm({
      title: row.title,
      slug: row.slug ?? "",
      description: row.description ?? "",
      badgeText: row.badgeText ?? "",
      bannerImageUrl: row.bannerImageUrl ?? "",
      discountId: row.discountId ?? null,
      couponId: row.couponId ?? null,
      startsAtUtc: row.startsAtUtc ?? null,
      endsAtUtc: row.endsAtUtc ?? null,
      displayOrder: row.displayOrder,
      isActive: row.isActive,
    });
    setPromoError(null);
    setPromoOpen(true);
  }

  async function savePromo(event: FormEvent) {
    event.preventDefault();
    if (!promoForm.title.trim()) {
      setPromoError("عنوان جشنواره الزامی است.");
      return;
    }
    setPromoSaving(true);
    setPromoError(null);
    try {
      const payload: CreatePromotionDto = {
        ...promoForm,
        title: promoForm.title.trim(),
        slug: promoForm.slug?.trim() || null,
        description: promoForm.description?.trim() || null,
        badgeText: promoForm.badgeText?.trim() || null,
        bannerImageUrl: promoForm.bannerImageUrl?.trim() || null,
      };
      if (editingPromo) {
        await updatePromotion(editingPromo.id, payload);
        toast.success("جشنواره ویرایش شد.");
      } else {
        await createPromotion(payload);
        toast.success("جشنواره جدید ایجاد شد.");
      }
      setPromoOpen(false);
      promosData.reload();
    } catch (error) {
      setPromoError(errorText(error));
    } finally {
      setPromoSaving(false);
    }
  }

  function openCreateDisc() {
    setEditingDisc(null);
    setDiscForm(INITIAL_DISCOUNT);
    setDiscError(null);
    setDiscOpen(true);
  }

  function openEditDisc(row: DiscountDto) {
    setEditingDisc(row);
    setDiscForm({
      title: row.title,
      description: row.description ?? "",
      discountType: row.discountType,
      discountValue: row.discountValue,
      targetType: row.targetType,
      targetProductId: row.targetProductId ?? null,
      targetCategoryId: row.targetCategoryId ?? null,
      startsAtUtc: row.startsAtUtc ?? null,
      endsAtUtc: row.endsAtUtc ?? null,
      maximumDiscountAmount: row.maximumDiscountAmount ?? null,
      priority: row.priority,
      isActive: row.isActive,
    });
    setDiscError(null);
    setDiscOpen(true);
  }

  async function saveDisc(event: FormEvent) {
    event.preventDefault();
    if (!discForm.title.trim()) {
      setDiscError("عنوان تخفیف الزامی است.");
      return;
    }
    setDiscSaving(true);
    setDiscError(null);
    try {
      const payload: CreateDiscountDto = {
        ...discForm,
        title: discForm.title.trim(),
        description: discForm.description?.trim() || null,
        targetProductId:
          discForm.targetType === DiscountTargetType.SpecificProducts
            ? discForm.targetProductId
            : null,
        targetCategoryId:
          discForm.targetType === DiscountTargetType.SpecificCategories
            ? discForm.targetCategoryId
            : null,
      };
      if (editingDisc) {
        await updateDiscount(editingDisc.id, payload);
        toast.success("تخفیف ویرایش شد.");
      } else {
        await createDiscount(payload);
        toast.success("تخفیف جدید ایجاد شد.");
      }
      setDiscOpen(false);
      discountsData.reload();
    } catch (error) {
      setDiscError(errorText(error));
    } finally {
      setDiscSaving(false);
    }
  }

  const promoColumns: DataTableColumn<PromotionDto>[] = [
    {
      id: "title",
      header: "عنوان جشنواره",
      cell: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.title}</span>
            {row.badgeText ? <Badge variant="info">{row.badgeText}</Badge> : null}
          </div>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            /{row.slug}
          </p>
        </div>
      ),
    },
    {
      id: "dates",
      header: "بازه زمانی",
      cell: (row) => (
        <div className="text-xs text-muted-foreground">
          <div>از: <DateDisplay value={row.startsAtUtc} mode="date" /></div>
          <div>تا: <DateDisplay value={row.endsAtUtc} mode="date" /></div>
        </div>
      ),
    },
    {
      id: "order",
      header: "ترتیب",
      cell: (row) => <span className="tabular-nums">{formatNumber(row.displayOrder)}</span>,
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
  ];

  const discColumns: DataTableColumn<DiscountDto>[] = [
    {
      id: "title",
      header: "عنوان تخفیف",
      cell: (row) => <span className="font-medium">{row.title}</span>,
    },
    {
      id: "value",
      header: "مقدار",
      cell: (row) => (
        <span className="font-semibold">
          {row.discountType === DiscountType.Percentage
            ? `${formatNumber(row.discountValue)}٪`
            : formatCurrency(row.discountValue, locale)}
        </span>
      ),
    },
    {
      id: "target",
      header: "محدوده",
      cell: (row) => DISCOUNT_TARGET_LABELS[row.targetType] ?? row.targetType,
    },
    {
      id: "dates",
      header: "بازه زمانی",
      hideOnMobile: true,
      cell: (row) => (
        <div className="text-xs text-muted-foreground">
          <div>از: <DateDisplay value={row.startsAtUtc} mode="date" /></div>
          <div>تا: <DateDisplay value={row.endsAtUtc} mode="date" /></div>
        </div>
      ),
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
        title="تخفیف‌ها و جشنواره‌های فروش"
        description="مدیریت جشنواره‌های ویژه و قوانین تخفیف خودکار روی محصولات و دسته‌بندی‌ها"
        crumbs={[{ label: "تخفیف‌ها و جشنواره‌ها" }]}
      />

      <Tabs defaultValue={canPromos ? "promotions" : "discounts"} className="space-y-4">
        <TabsList>
          {canPromos ? (
            <TabsTrigger value="promotions">
              <Sparkles className="me-1.5 size-4" aria-hidden />
              جشنواره‌ها
            </TabsTrigger>
          ) : null}
          {canDiscounts ? (
            <TabsTrigger value="discounts">
              <Percent className="me-1.5 size-4" aria-hidden />
              قوانین تخفیف
            </TabsTrigger>
          ) : null}
        </TabsList>

        {canPromos ? (
          <TabsContent value="promotions">
            <DataTable
              columns={promoColumns}
              rows={promosData.data?.items}
              getRowId={(r) => r.id}
              caption="فهرست جشنواره‌ها"
              loading={promosData.loading}
              failed={promosData.failed}
              onRetry={promosData.reload}
              searchText={(r) => [r.title, r.slug, r.badgeText]}
              toolbar={
                <Can controller="AdminPromotions" action="CreatePromotion">
                  <Button size="sm" onClick={openCreatePromo}>
                    <Plus className="size-4" aria-hidden />
                    ایجاد جشنواره
                  </Button>
                </Can>
              }
              serverPagination={
                promosData.data
                  ? {
                      page: promosData.data.pageNumber,
                      pageSize: promosData.data.pageSize,
                      total: promosData.data.totalCount,
                      onPageChange: setPromoPage,
                    }
                  : undefined
              }
              actions={(row) => (
                <div className="inline-flex items-center gap-1">
                  <Can controller="AdminPromotions" action="UpdatePromotion">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditPromo(row)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </Can>
                  <Can controller="AdminPromotions" action="DeletePromotion">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeletePromoTarget(row)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              )}
              empty={{
                icon: <Sparkles className="size-5" aria-hidden />,
                title: "جشنواره‌ای ثبت نشده است",
                description: "برای کمپین‌های فروش، جشنواره جدید ایجاد کنید.",
              }}
            />
          </TabsContent>
        ) : null}

        {canDiscounts ? (
          <TabsContent value="discounts">
            <DataTable
              columns={discColumns}
              rows={discountsData.data?.items}
              getRowId={(r) => r.id}
              caption="فهرست تخفیف‌ها"
              loading={discountsData.loading}
              failed={discountsData.failed}
              onRetry={discountsData.reload}
              searchText={(r) => [r.title, r.description]}
              toolbar={
                <Can controller="AdminPromotions" action="CreateDiscount">
                  <Button size="sm" onClick={openCreateDisc}>
                    <Plus className="size-4" aria-hidden />
                    ایجاد تخفیف
                  </Button>
                </Can>
              }
              serverPagination={
                discountsData.data
                  ? {
                      page: discountsData.data.pageNumber,
                      pageSize: discountsData.data.pageSize,
                      total: discountsData.data.totalCount,
                      onPageChange: setDiscPage,
                    }
                  : undefined
              }
              actions={(row) => (
                <div className="inline-flex items-center gap-1">
                  <Can controller="AdminPromotions" action="UpdateDiscount">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditDisc(row)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </Can>
                  <Can controller="AdminPromotions" action="DeleteDiscount">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeleteDiscTarget(row)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              )}
              empty={{
                icon: <Percent className="size-5" aria-hidden />,
                title: "تخفیفی ثبت نشده است",
                description: "قوانین تخفیف خودکار را از این بخش تعریف کنید.",
              }}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      {/* Promotion Dialog */}
      <FormDialog
        open={promoOpen}
        onOpenChange={(open) => {
          if (!promoSaving) setPromoOpen(open);
        }}
        title={editingPromo ? "ویرایش جشنواره" : "ایجاد جشنواره جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void savePromo(e)} className="space-y-4">
          <FormAlert message={promoError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان *</Label>
              <Input
                value={promoForm.title}
                onChange={(e) => setPromoForm((s) => ({ ...s, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>نامک (Slug)</Label>
              <Input
                dir="ltr"
                value={promoForm.slug ?? ""}
                onChange={(e) => setPromoForm((s) => ({ ...s, slug: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>متن نشان (Badge)</Label>
              <Input
                value={promoForm.badgeText ?? ""}
                onChange={(e) => setPromoForm((s) => ({ ...s, badgeText: e.target.value }))}
                placeholder="تخفیف ویژه"
              />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                value={promoForm.displayOrder}
                onChange={(e) =>
                  setPromoForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="promo-banner"
                label="تصویر بنر جشنواره"
                value={promoForm.bannerImageUrl ?? ""}
                onChange={(bannerImageUrl) => setPromoForm((s) => ({ ...s, bannerImageUrl }))}
                category="banners"
              />
            </div>
            <div className="space-y-1.5">
              <Label>تخفیف مرتبط (اختیاری)</Label>
              <SearchableSelect<string>
                value={promoForm.discountId ?? null}
                onChange={(discountId) => setPromoForm((s) => ({ ...s, discountId }))}
                onClear={() => setPromoForm((s) => ({ ...s, discountId: null }))}
                options={(discountsData.data?.items ?? []).map((d) => ({
                  value: d.id,
                  label: d.title,
                }))}
                placeholder="انتخاب تخفیف…"
              />
            </div>
            <div className="space-y-1.5">
              <Label>کوپن مرتبط (اختیاری)</Label>
              <SearchableSelect<string>
                value={promoForm.couponId ?? null}
                onChange={(couponId) => setPromoForm((s) => ({ ...s, couponId }))}
                onClear={() => setPromoForm((s) => ({ ...s, couponId: null }))}
                options={(couponsData.data?.items ?? []).map((c) => ({
                  value: c.id,
                  label: `${c.code} - ${c.title}`,
                }))}
                placeholder="انتخاب کوپن…"
              />
            </div>
            <div className="space-y-1.5">
              <Label>شروع جشنواره</Label>
              <DateTimePicker
                value={promoForm.startsAtUtc ?? null}
                onChange={(v) => setPromoForm((s) => ({ ...s, startsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>پایان جشنواره</Label>
              <DateTimePicker
                value={promoForm.endsAtUtc ?? null}
                onChange={(v) => setPromoForm((s) => ({ ...s, endsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>توضیحات</Label>
              <Input
                value={promoForm.description ?? ""}
                onChange={(e) => setPromoForm((s) => ({ ...s, description: e.target.value }))}
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={promoForm.isActive}
                onCheckedChange={(v) => setPromoForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              جشنواره فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPromoOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={promoSaving}>
              {promoSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Discount Dialog */}
      <FormDialog
        open={discOpen}
        onOpenChange={(open) => {
          if (!discSaving) setDiscOpen(open);
        }}
        title={editingDisc ? "ویرایش قانون تخفیف" : "ایجاد قانون تخفیف جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void saveDisc(e)} className="space-y-4">
          <FormAlert message={discError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>عنوان تخفیف *</Label>
              <Input
                value={discForm.title}
                onChange={(e) => setDiscForm((s) => ({ ...s, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>نوع تخفیف</Label>
              <SearchableSelect<number>
                value={discForm.discountType}
                onChange={(v) => setDiscForm((s) => ({ ...s, discountType: v as DiscountType }))}
                options={Object.entries(DISCOUNT_TYPE_LABELS).map(([k, label]) => ({
                  value: Number(k),
                  label,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>مقدار تخفیف *</Label>
              <Input
                type="number"
                min={0.01}
                step="any"
                value={discForm.discountValue}
                onChange={(e) =>
                  setDiscForm((s) => ({ ...s, discountValue: Number(e.target.value) || 0 }))
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>محدوده تخفیف</Label>
              <SearchableSelect<number>
                value={discForm.targetType}
                onChange={(v) =>
                  setDiscForm((s) => ({ ...s, targetType: v as DiscountTargetType }))
                }
                options={Object.entries(DISCOUNT_TARGET_LABELS).map(([k, label]) => ({
                  value: Number(k),
                  label,
                }))}
              />
            </div>
            {discForm.targetType === DiscountTargetType.SpecificProducts ? (
              <div className="space-y-1.5">
                <Label>محصول هدف</Label>
                <SearchableSelect<string>
                  value={discForm.targetProductId ?? null}
                  onChange={(targetProductId) =>
                    setDiscForm((s) => ({ ...s, targetProductId }))
                  }
                  onClear={() => setDiscForm((s) => ({ ...s, targetProductId: null }))}
                  options={(productsData.data?.items ?? []).map((p) => ({
                    value: p.id,
                    label: p.name,
                  }))}
                  placeholder="انتخاب محصول…"
                />
              </div>
            ) : null}
            {discForm.targetType === DiscountTargetType.SpecificCategories ? (
              <div className="space-y-1.5">
                <Label>دسته‌بندی هدف</Label>
                <SearchableSelect<string>
                  value={discForm.targetCategoryId ?? null}
                  onChange={(targetCategoryId) =>
                    setDiscForm((s) => ({ ...s, targetCategoryId }))
                  }
                  onClear={() => setDiscForm((s) => ({ ...s, targetCategoryId: null }))}
                  options={(categoriesData.data ?? []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  placeholder="انتخاب دسته‌بندی…"
                />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label>سقف تخفیف</Label>
              <Input
                type="number"
                value={discForm.maximumDiscountAmount ?? ""}
                onChange={(e) =>
                  setDiscForm((s) => ({
                    ...s,
                    maximumDiscountAmount: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>اولویت</Label>
              <Input
                type="number"
                value={discForm.priority}
                onChange={(e) =>
                  setDiscForm((s) => ({ ...s, priority: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>شروع تخفیف</Label>
              <DateTimePicker
                value={discForm.startsAtUtc ?? null}
                onChange={(v) => setDiscForm((s) => ({ ...s, startsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>پایان تخفیف</Label>
              <DateTimePicker
                value={discForm.endsAtUtc ?? null}
                onChange={(v) => setDiscForm((s) => ({ ...s, endsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>توضیحات</Label>
              <Input
                value={discForm.description ?? ""}
                onChange={(e) => setDiscForm((s) => ({ ...s, description: e.target.value }))}
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={discForm.isActive}
                onCheckedChange={(v) => setDiscForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDiscOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={discSaving}>
              {discSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deletePromoTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeletePromoTarget(null);
        }}
        title="حذف جشنواره"
        description={`جشنواره «${deletePromoTarget?.title ?? ""}» حذف شود؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deletePromoTarget) return;
          await deletePromotion(deletePromoTarget.id);
          toast.success("جشنواره حذف شد.");
          setDeletePromoTarget(null);
          promosData.reload();
        }}
      />

      <ConfirmDialog
        open={deleteDiscTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteDiscTarget(null);
        }}
        title="حذف قانون تخفیف"
        description={`تخفیف «${deleteDiscTarget?.title ?? ""}» حذف شود؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteDiscTarget) return;
          await deleteDiscount(deleteDiscTarget.id);
          toast.success("تخفیف حذف شد.");
          setDeleteDiscTarget(null);
          discountsData.reload();
        }}
      />
    </div>
  );
}
