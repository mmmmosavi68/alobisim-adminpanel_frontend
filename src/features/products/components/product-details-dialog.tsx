import { Loader2, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/form-dialog";
import { resolveMediaUrl } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { PRODUCT_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createProductVariant,
  deleteProductVariant,
  getProductById,
  getProductSpecifications,
  listAttributes,
  listProductVariants,
  setProductSpecifications,
  updateProductVariant,
} from "@/services/catalog.service";
import {
  AttributeDataType,
  type CreateProductVariantDto,
  type ProductAttributeDto,
  type ProductDetailsDto,
  type ProductSpecValueRequestDto,
  type ProductVariantDto,
} from "@/types/ecommerce";

export function ProductDetailsDialog({
  open,
  onOpenChange,
  productId,
  onChanged,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string | null;
  onChanged: () => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="جزئیات، تنوع‌ها و مشخصات فنی محصول"
      size="2xl"
    >
      {open && productId ? (
        <ProductDetailsBody
          key={productId}
          productId={productId}
          onChanged={onChanged}
        />
      ) : null}
    </FormDialog>
  );
}

function ProductDetailsBody({
  productId,
  onChanged,
}: {
  productId: string;
  onChanged: () => void;
}) {
  const { locale, formatNumber } = useI18n();
  const { notifyError } = useApiError();

  const { allowed: canGetVariants } = usePermission("AdminProducts", "GetVariants");
  const { allowed: canSetSpecs } = usePermission("AdminProducts", "SetSpecifications");
  const { allowed: canListAttrs } = usePermission("AdminSpecifications", "GetAttributes");

  const [detail, setDetail] = useState<ProductDetailsDto | null>(null);
  const [variants, setVariants] = useState<ProductVariantDto[]>([]);
  const [attributes, setAttributes] = useState<ProductAttributeDto[]>([]);
  const [specRows, setSpecRows] = useState<ProductSpecValueRequestDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Variant form
  const [variantFormOpen, setVariantFormOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariantDto | null>(null);
  const [vName, setVName] = useState("");
  const [vSku, setVSku] = useState("");
  const [vColor, setVColor] = useState("");
  const [vColorHex, setVColorHex] = useState("");
  const [vModel, setVModel] = useState("");
  const [vPackage, setVPackage] = useState("");
  const [vWeight, setVWeight] = useState("");
  const [vPrice, setVPrice] = useState("");
  const [vStock, setVStock] = useState("0");
  const [vDefault, setVDefault] = useState(false);
  const [vActive, setVActive] = useState(true);
  const [vSaving, setVSaving] = useState(false);
  const [deleteVariantTarget, setDeleteVariantTarget] = useState<ProductVariantDto | null>(null);

  const [specSaving, setSpecSaving] = useState(false);

  async function loadAll() {
    setLoading(true);
    try {
      const [prod, vars, specs, attrs] = await Promise.all([
        getProductById(productId),
        canGetVariants ? listProductVariants(productId) : Promise.resolve([]),
        getProductSpecifications(productId).catch(() => []),
        canListAttrs ? listAttributes() : Promise.resolve([]),
      ]);
      setDetail(prod);
      setVariants(vars.length > 0 ? vars : prod.variants);
      setAttributes(attrs);
      setSpecRows(
        specs.map((s) => ({
          attributeId: s.attributeId,
          attributeValueId: s.attributeValueId ?? null,
          rawValue: s.rawValue ?? null,
          numericValue: s.numericValue ?? null,
          booleanValue: s.booleanValue ?? null,
          displayOrder: s.displayOrder,
          isHighlighted: s.isHighlighted,
        })),
      );
    } catch (error) {
      notifyError(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getProductById(productId, controller.signal),
      canGetVariants ? listProductVariants(productId, controller.signal) : Promise.resolve([]),
      getProductSpecifications(productId, controller.signal).catch(() => []),
      canListAttrs ? listAttributes(controller.signal) : Promise.resolve([]),
    ])
      .then(([prod, vars, specs, attrs]) => {
        if (controller.signal.aborted) return;
        setDetail(prod);
        setVariants(vars.length > 0 ? vars : prod.variants);
        setAttributes(attrs);
        setSpecRows(
          specs.map((s) => ({
            attributeId: s.attributeId,
            attributeValueId: s.attributeValueId ?? null,
            rawValue: s.rawValue ?? null,
            numericValue: s.numericValue ?? null,
            booleanValue: s.booleanValue ?? null,
            displayOrder: s.displayOrder,
            isHighlighted: s.isHighlighted,
          })),
        );
        setLoading(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        notifyError(error);
        setLoading(false);
      });
    return () => controller.abort();
  }, [productId, canGetVariants, canListAttrs, notifyError]);

  function openVariantCreate() {
    setEditingVariant(null);
    setVName("");
    setVSku("");
    setVColor("");
    setVColorHex("");
    setVModel("");
    setVPackage("");
    setVWeight("");
    setVPrice("");
    setVStock("0");
    setVDefault(variants.length === 0);
    setVActive(true);
    setVariantFormOpen(true);
  }

  function openVariantEdit(v: ProductVariantDto) {
    setEditingVariant(v);
    setVName(v.name);
    setVSku(v.sku);
    setVColor(v.colorName ?? "");
    setVColorHex(v.colorHex ?? "");
    setVModel(v.modelCode ?? "");
    setVPackage(v.packageOption ?? "");
    setVWeight(v.weightGrams != null ? String(v.weightGrams) : "");
    setVPrice(v.price ? String(v.price.sellingPrice) : "");
    setVStock(String(v.availableStock));
    setVDefault(v.isDefault);
    setVActive(v.isActive);
    setVariantFormOpen(true);
  }

  async function saveVariant(event: FormEvent) {
    event.preventDefault();
    if (!vName.trim() || !vSku.trim()) return;
    setVSaving(true);
    try {
      const priceNum = vPrice.trim() ? Number(vPrice) : null;
      const dto: CreateProductVariantDto = {
        name: vName.trim(),
        sku: vSku.trim(),
        colorName: vColor.trim() || null,
        colorHex: vColorHex.trim() || null,
        modelCode: vModel.trim() || null,
        packageOption: vPackage.trim() || null,
        weightGrams: vWeight.trim() ? Number(vWeight) : null,
        isDefault: vDefault,
        displayOrder: editingVariant?.displayOrder ?? variants.length,
        isActive: vActive,
        price:
          priceNum !== null
            ? { originalPrice: priceNum, sellingPrice: priceNum }
            : null,
        initialStock: editingVariant ? null : Number(vStock) || 0,
        minimumStockThreshold: 2,
      };
      if (editingVariant) {
        await updateProductVariant(productId, editingVariant.id, dto);
        toast.success("تنوع محصول ویرایش شد.");
      } else {
        await createProductVariant(productId, dto);
        toast.success("تنوع جدید ایجاد شد.");
      }
      setVariantFormOpen(false);
      await loadAll();
      onChanged();
    } catch (error) {
      notifyError(error);
    } finally {
      setVSaving(false);
    }
  }

  async function confirmDeleteVariant() {
    if (!deleteVariantTarget) return;
    await deleteProductVariant(productId, deleteVariantTarget.id);
    toast.success("تنوع محصول حذف شد.");
    setDeleteVariantTarget(null);
    await loadAll();
    onChanged();
  }

  function addSpecRow() {
    const unused = attributes.find((a) => !specRows.some((r) => r.attributeId === a.id));
    if (!unused) {
      toast.info("همه ویژگی‌های تعریف‌شده به این محصول اضافه شده‌اند.");
      return;
    }
    setSpecRows((prev) => [
      ...prev,
      {
        attributeId: unused.id,
        attributeValueId: null,
        rawValue: "",
        numericValue: null,
        booleanValue: false,
        displayOrder: prev.length + 1,
        isHighlighted: false,
      },
    ]);
  }

  async function saveSpecs() {
    setSpecSaving(true);
    try {
      await setProductSpecifications(productId, specRows);
      toast.success("مشخصات فنی محصول ذخیره شد.");
      await loadAll();
      onChanged();
    } catch (error) {
      notifyError(error);
    } finally {
      setSpecSaving(false);
    }
  }

  if (loading || !detail) {
    return (
      <div className="space-y-3 py-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const statusMeta = PRODUCT_STATUS_META[detail.status];

  return (
    <Tabs defaultValue="overview" className="space-y-4">
      <TabsList>
        <TabsTrigger value="overview">نمای کلی</TabsTrigger>
        <TabsTrigger value="variants">تنوع‌ها ({formatNumber(variants.length)})</TabsTrigger>
        <TabsTrigger value="specs">مشخصات فنی ({formatNumber(specRows.length)})</TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="space-y-4">
        <div className="flex flex-wrap items-start gap-4 rounded-xl border bg-muted/20 p-4">
          {detail.mainImageUrl ? (
            <img
              src={resolveMediaUrl(detail.mainImageUrl)}
              alt={detail.name}
              className="size-24 rounded-lg border object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold">{detail.name}</h3>
              <Badge variant={statusMeta?.tone ?? "outline"}>{statusMeta?.label}</Badge>
              <StatusBadge active={detail.isPublished} activeLabel="منتشرشده" inactiveLabel="پیش‌نویس" />
            </div>
            <p className="font-mono text-xs text-muted-foreground" dir="ltr">
              SKU: {detail.sku} | /{detail.slug}
            </p>
            <p className="text-sm text-muted-foreground">{detail.shortDescription || "—"}</p>
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              <span>
                قیمت مؤثر:{" "}
                <strong className="text-primary">
                  {formatCurrency(detail.price.effectivePrice, locale)}
                </strong>
              </span>
              <span>
                موجودی: <strong>{formatNumber(detail.availableStock)}</strong>
              </span>
              <span>برند: {detail.brandName || "—"}</span>
              <span>دسته‌بندی: {detail.primaryCategoryName || "—"}</span>
            </div>
          </div>
        </div>

        {detail.images.length > 0 ? (
          <div className="space-y-2">
            <Label>گالری تصاویر ({formatNumber(detail.images.length)})</Label>
            <div className="flex flex-wrap gap-2">
              {detail.images.map((img, i) => (
                <img
                  key={img.id ?? i}
                  src={resolveMediaUrl(img.imageUrl)}
                  alt={img.altText || detail.name}
                  className="size-16 rounded-lg border object-cover"
                />
              ))}
            </div>
          </div>
        ) : null}
      </TabsContent>

      <TabsContent value="variants" className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            مدیریت رنگ‌ها، بسته‌بندی‌ها و مدل‌های مختلف این محصول
          </p>
          <Can controller="AdminProducts" action="CreateVariant">
            <Button type="button" size="sm" onClick={openVariantCreate}>
              <Plus className="size-4" aria-hidden />
              افزودن تنوع
            </Button>
          </Can>
        </div>

        {variantFormOpen ? (
          <form onSubmit={(e) => void saveVariant(e)} className="grid gap-3 rounded-xl border bg-muted/20 p-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>نام تنوع *</Label>
              <Input value={vName} onChange={(e) => setVName(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>SKU *</Label>
              <Input dir="ltr" value={vSku} onChange={(e) => setVSku(e.target.value)} required />
            </div>
            <div className="space-y-1">
              <Label>قیمت فروش (اختیاری)</Label>
              <Input type="number" value={vPrice} onChange={(e) => setVPrice(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>رنگ</Label>
              <Input value={vColor} onChange={(e) => setVColor(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>کد رنگ (Hex)</Label>
              <Input dir="ltr" value={vColorHex} onChange={(e) => setVColorHex(e.target.value)} placeholder="#111827" />
            </div>
            <div className="space-y-1">
              <Label>کد مدل</Label>
              <Input dir="ltr" value={vModel} onChange={(e) => setVModel(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>بسته‌بندی</Label>
              <Input value={vPackage} onChange={(e) => setVPackage(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>وزن (گرم)</Label>
              <Input type="number" value={vWeight} onChange={(e) => setVWeight(e.target.value)} />
            </div>
            {!editingVariant ? (
              <div className="space-y-1">
                <Label>موجودی اولیه</Label>
                <Input type="number" min={0} value={vStock} onChange={(e) => setVStock(e.target.value)} />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
              <label className="flex items-center gap-2 text-xs">
                <Checkbox checked={vDefault} onCheckedChange={(v) => setVDefault(Boolean(v))} />
                تنوع پیش‌فرض
              </label>
              <label className="flex items-center gap-2 text-xs">
                <Checkbox checked={vActive} onCheckedChange={(v) => setVActive(Boolean(v))} />
                فعال
              </label>
              <div className="ms-auto flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setVariantFormOpen(false)}>
                  انصراف
                </Button>
                <Button type="submit" size="sm" disabled={vSaving}>
                  {vSaving ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : null}
                  ذخیره تنوع
                </Button>
              </div>
            </div>
          </form>
        ) : null}

        {variants.length === 0 ? (
          <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
            تنوعی برای این محصول ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-2">
            {variants.map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  {v.colorHex ? (
                    <span
                      className="size-4 rounded-full border"
                      style={{ backgroundColor: v.colorHex }}
                    />
                  ) : null}
                  <div>
                    <p className="font-medium">
                      {v.name}{" "}
                      {v.isDefault ? <Badge variant="info">پیش‌فرض</Badge> : null}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                      {v.sku} | موجودی: {formatNumber(v.availableStock)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {v.price ? (
                    <span className="text-xs font-semibold">
                      {formatCurrency(v.price.effectivePrice, locale)}
                    </span>
                  ) : null}
                  <StatusBadge active={v.isActive} />
                  <Can controller="AdminProducts" action="UpdateVariant">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openVariantEdit(v)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </Can>
                  <Can controller="AdminProducts" action="DeleteVariant">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeleteVariantTarget(v)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="specs" className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            مقادیر مشخصات فنی قابل نمایش در صفحه محصول
          </p>
          {canSetSpecs ? (
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addSpecRow}>
                <Plus className="size-4" aria-hidden />
                افزودن ویژگی
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={specSaving}
                onClick={() => void saveSpecs()}
              >
                {specSaving ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Save className="size-4" aria-hidden />
                )}
                ذخیره مشخصات
              </Button>
            </div>
          ) : null}
        </div>

        {specRows.length === 0 ? (
          <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
            مشخصه فنی برای این محصول ثبت نشده است.
          </p>
        ) : (
          <div className="space-y-2">
            {specRows.map((row, idx) => {
              const attr = attributes.find((a) => a.id === row.attributeId);
              return (
                <div
                  key={row.attributeId + idx}
                  className="grid items-center gap-2 rounded-lg border bg-muted/20 p-2.5 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <SearchableSelect<string>
                      value={row.attributeId}
                      onChange={(attributeId) =>
                        setSpecRows((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  attributeId,
                                  attributeValueId: null,
                                  rawValue: "",
                                  numericValue: null,
                                }
                              : item,
                          ),
                        )
                      }
                      options={attributes.map((a) => ({
                        value: a.id,
                        label: a.unit ? `${a.name} (${a.unit})` : a.name,
                      }))}
                    />
                  </div>

                  <div className="sm:col-span-4">
                    {attr &&
                    (attr.dataType === AttributeDataType.Select ||
                      attr.dataType === AttributeDataType.MultiSelect) &&
                    attr.allowedValues.length > 0 ? (
                      <SearchableSelect<string>
                        value={row.attributeValueId ?? null}
                        onChange={(attributeValueId) =>
                          setSpecRows((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, attributeValueId } : item,
                            ),
                          )
                        }
                        options={attr.allowedValues
                          .filter((v) => v.id)
                          .map((v) => ({
                            value: String(v.id),
                            label: v.displayText || v.value,
                          }))}
                        placeholder="انتخاب مقدار…"
                      />
                    ) : attr?.dataType === AttributeDataType.Boolean ? (
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox
                          checked={Boolean(row.booleanValue)}
                          onCheckedChange={(v) =>
                            setSpecRows((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, booleanValue: Boolean(v) } : item,
                              ),
                            )
                          }
                        />
                        دارد / بله
                      </label>
                    ) : attr?.dataType === AttributeDataType.Number ? (
                      <Input
                        type="number"
                        placeholder="مقدار عددی"
                        value={row.numericValue ?? ""}
                        onChange={(e) =>
                          setSpecRows((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    numericValue: e.target.value ? Number(e.target.value) : null,
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    ) : (
                      <Input
                        placeholder="مقدار متنی"
                        value={row.rawValue ?? ""}
                        onChange={(e) =>
                          setSpecRows((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, rawValue: e.target.value } : item,
                            ),
                          )
                        }
                      />
                    )}
                  </div>

                  <label className="flex items-center gap-1.5 text-xs sm:col-span-3">
                    <Checkbox
                      checked={row.isHighlighted}
                      onCheckedChange={(v) =>
                        setSpecRows((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, isHighlighted: Boolean(v) } : item,
                          ),
                        )
                      }
                    />
                    مشخصه برجسته
                  </label>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive sm:col-span-1"
                    onClick={() => setSpecRows((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </TabsContent>

      <ConfirmDialog
        open={deleteVariantTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteVariantTarget(null);
        }}
        title="حذف تنوع محصول"
        description={`آیا از حذف تنوع «${deleteVariantTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={confirmDeleteVariant}
      />
    </Tabs>
  );
}
