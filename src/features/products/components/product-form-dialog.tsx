import { Loader2, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApiError } from "@/hooks/use-api-error";
import { PRODUCT_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { createProduct, updateProduct } from "@/services/catalog.service";
import {
  ProductStatus,
  type BrandDto,
  type CategoryDto,
  type CreateProductDto,
  type ProductDetailsDto,
  type ProductImageDto,
  type UpdateProductDto,
} from "@/types/ecommerce";

type ProductFormState = {
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  fullDescription: string;
  mainImageUrl: string;
  brandId: string;
  primaryCategoryId: string;
  categoryIds: string[];
  status: ProductStatus;
  isPublished: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isPhysical: boolean;
  weightGrams: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  originalPrice: string;
  sellingPrice: string;
  discountedPrice: string;
  discountStartAtUtc: string;
  discountEndAtUtc: string;
  initialStock: string;
  minimumStockThreshold: string;
  tagsText: string;
  images: ProductImageDto[];
};

function toInitialState(product: ProductDetailsDto | null): ProductFormState {
  if (!product) {
    return {
      name: "",
      slug: "",
      sku: "",
      shortDescription: "",
      fullDescription: "",
      mainImageUrl: "",
      brandId: "",
      primaryCategoryId: "",
      categoryIds: [],
      status: ProductStatus.Published,
      isPublished: true,
      isFeatured: false,
      isNew: true,
      isPhysical: true,
      weightGrams: "",
      lengthCm: "",
      widthCm: "",
      heightCm: "",
      seoTitle: "",
      seoDescription: "",
      seoKeywords: "",
      originalPrice: "",
      sellingPrice: "",
      discountedPrice: "",
      discountStartAtUtc: "",
      discountEndAtUtc: "",
      initialStock: "0",
      minimumStockThreshold: "5",
      tagsText: "",
      images: [],
    };
  }
  return {
    name: product.name,
    slug: product.slug ?? "",
    sku: product.sku,
    shortDescription: product.shortDescription ?? "",
    fullDescription: product.fullDescription ?? "",
    mainImageUrl: product.mainImageUrl ?? "",
    brandId: product.brandId ?? "",
    primaryCategoryId: product.primaryCategoryId ?? "",
    categoryIds: product.categories.map((c) => c.id),
    status: product.status,
    isPublished: product.isPublished,
    isFeatured: product.isFeatured,
    isNew: product.isNew,
    isPhysical: product.isPhysical,
    weightGrams: product.weightGrams != null ? String(product.weightGrams) : "",
    lengthCm: product.lengthCm != null ? String(product.lengthCm) : "",
    widthCm: product.widthCm != null ? String(product.widthCm) : "",
    heightCm: product.heightCm != null ? String(product.heightCm) : "",
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    seoKeywords: product.seoKeywords ?? "",
    originalPrice: String(product.price?.originalPrice ?? ""),
    sellingPrice: String(product.price?.sellingPrice ?? ""),
    discountedPrice:
      product.price?.discountedPrice != null ? String(product.price.discountedPrice) : "",
    discountStartAtUtc: "",
    discountEndAtUtc: product.price?.discountEndAtUtc ?? "",
    initialStock: String(product.availableStock ?? 0),
    minimumStockThreshold: "5",
    tagsText: product.tags.join("، "),
    images: product.images ?? [],
  };
}

function toNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  brands,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductDetailsDto | null;
  categories: CategoryDto[];
  brands: BrandDto[];
  onSaved: () => void;
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={product ? `ویرایش محصول «${product.name}»` : "ایجاد محصول جدید"}
      description="اطلاعات محصول، قیمت‌گذاری، تصاویر گالری و مشخصات سئو را تکمیل کنید."
      size="2xl"
    >
      {open ? (
        <ProductFormBody
          key={product?.id ?? "new"}
          product={product}
          categories={categories}
          brands={brands}
          onCancel={() => onOpenChange(false)}
          onSaved={() => {
            onOpenChange(false);
            onSaved();
          }}
        />
      ) : null}
    </FormDialog>
  );
}

function ProductFormBody({
  product,
  categories,
  brands,
  onCancel,
  onSaved,
}: {
  product: ProductDetailsDto | null;
  categories: CategoryDto[];
  brands: BrandDto[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { errorText } = useApiError();
  const [form, setForm] = useState<ProductFormState>(() => toInitialState(product));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleCategory(id: string, checked: boolean) {
    setForm((s) => {
      const nextIds = checked
        ? Array.from(new Set([...s.categoryIds, id]))
        : s.categoryIds.filter((x) => x !== id);
      const nextPrimary =
        checked && !s.primaryCategoryId
          ? id
          : !checked && s.primaryCategoryId === id
            ? (nextIds[0] ?? "")
            : s.primaryCategoryId;
      return { ...s, categoryIds: nextIds, primaryCategoryId: nextPrimary };
    });
  }

  function addGalleryImage() {
    setForm((s) => ({
      ...s,
      images: [
        ...s.images,
        { imageUrl: "", altText: "", isMain: s.images.length === 0, displayOrder: s.images.length },
      ],
    }));
  }

  function updateGalleryImage(index: number, patch: Partial<ProductImageDto>) {
    setForm((s) => ({
      ...s,
      images: s.images.map((img, i) => {
        if (patch.isMain) {
          return i === index ? { ...img, ...patch, isMain: true } : { ...img, isMain: false };
        }
        return i === index ? { ...img, ...patch } : img;
      }),
    }));
  }

  function removeGalleryImage(index: number) {
    setForm((s) => ({
      ...s,
      images: s.images.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      setError("نام محصول و کد کالا (SKU) الزامی است.");
      return;
    }
    const sellingPrice = Number(form.sellingPrice);
    if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
      setError("قیمت فروش معتبر وارد کنید.");
      return;
    }
    const originalPrice = form.originalPrice.trim()
      ? Number(form.originalPrice)
      : sellingPrice;

    const categoryIds = Array.from(
      new Set([
        ...form.categoryIds,
        ...(form.primaryCategoryId ? [form.primaryCategoryId] : []),
      ]),
    );

    const tags = form.tagsText
      .split(/[،,]/)
      .map((t) => t.trim())
      .filter(Boolean);

    const images = form.images
      .filter((img) => img.imageUrl.trim())
      .map((img, idx) => ({
        imageUrl: img.imageUrl.trim(),
        altText: img.altText?.trim() || null,
        productVariantId: img.productVariantId ?? null,
        isMain: img.isMain,
        displayOrder: Number(img.displayOrder) || idx,
      }));

    const pricePayload = {
      originalPrice,
      sellingPrice,
      discountedPrice: toNullableNumber(form.discountedPrice),
      discountStartAtUtc: form.discountStartAtUtc || null,
      discountEndAtUtc: form.discountEndAtUtc || null,
    };

    setSaving(true);
    setError(null);
    try {
      if (product) {
        const dto: UpdateProductDto = {
          name: form.name.trim(),
          slug: form.slug.trim() || null,
          sku: form.sku.trim(),
          shortDescription: form.shortDescription.trim() || null,
          fullDescription: form.fullDescription.trim() || null,
          mainImageUrl: form.mainImageUrl.trim() || null,
          brandId: form.brandId || null,
          primaryCategoryId: form.primaryCategoryId || null,
          categoryIds,
          status: form.status,
          isPublished: form.isPublished,
          isFeatured: form.isFeatured,
          isNew: form.isNew,
          isPhysical: form.isPhysical,
          weightGrams: toNullableNumber(form.weightGrams),
          lengthCm: toNullableNumber(form.lengthCm),
          widthCm: toNullableNumber(form.widthCm),
          heightCm: toNullableNumber(form.heightCm),
          seoTitle: form.seoTitle.trim() || null,
          seoDescription: form.seoDescription.trim() || null,
          seoKeywords: form.seoKeywords.trim() || null,
          price: pricePayload,
          tags,
          images,
        };
        await updateProduct(product.id, dto);
        toast.success("محصول با موفقیت ویرایش شد.");
      } else {
        const dto: CreateProductDto = {
          name: form.name.trim(),
          slug: form.slug.trim() || null,
          sku: form.sku.trim(),
          shortDescription: form.shortDescription.trim() || null,
          fullDescription: form.fullDescription.trim() || null,
          mainImageUrl: form.mainImageUrl.trim() || null,
          brandId: form.brandId || null,
          primaryCategoryId: form.primaryCategoryId || null,
          categoryIds,
          status: form.status,
          isPublished: form.isPublished,
          isFeatured: form.isFeatured,
          isNew: form.isNew,
          isPhysical: form.isPhysical,
          weightGrams: toNullableNumber(form.weightGrams),
          lengthCm: toNullableNumber(form.lengthCm),
          widthCm: toNullableNumber(form.widthCm),
          heightCm: toNullableNumber(form.heightCm),
          seoTitle: form.seoTitle.trim() || null,
          seoDescription: form.seoDescription.trim() || null,
          seoKeywords: form.seoKeywords.trim() || null,
          price: pricePayload,
          initialStock: Math.max(0, Number(form.initialStock) || 0),
          minimumStockThreshold: Math.max(0, Number(form.minimumStockThreshold) || 5),
          tags,
          images,
        };
        await createProduct(dto);
        toast.success("محصول جدید با موفقیت ایجاد شد.");
      }
      onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <FormAlert message={error} />

      <Tabs defaultValue="basic" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="basic">اطلاعات پایه</TabsTrigger>
          <TabsTrigger value="pricing">قیمت و موجودی</TabsTrigger>
          <TabsTrigger value="media">تصاویر</TabsTrigger>
          <TabsTrigger value="seo">ابعاد و سئو</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">
                نام محصول <span className="text-destructive">*</span>
              </Label>
              <Input
                id="p-name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                maxLength={250}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-sku">
                کد کالا (SKU) <span className="text-destructive">*</span>
              </Label>
              <Input
                id="p-sku"
                dir="ltr"
                value={form.sku}
                onChange={(e) => setForm((s) => ({ ...s, sku: e.target.value }))}
                maxLength={100}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-slug">نامک (Slug)</Label>
              <Input
                id="p-slug"
                dir="ltr"
                value={form.slug}
                onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))}
                maxLength={280}
              />
            </div>
            <div className="space-y-1.5">
              <Label>برند</Label>
              <SearchableSelect<string>
                value={form.brandId || null}
                onChange={(brandId) => setForm((s) => ({ ...s, brandId }))}
                onClear={() => setForm((s) => ({ ...s, brandId: "" }))}
                options={brands.map((b) => ({ value: b.id, label: b.name }))}
                placeholder="انتخاب برند…"
              />
            </div>
            <div className="space-y-1.5">
              <Label>دسته‌بندی اصلی</Label>
              <SearchableSelect<string>
                value={form.primaryCategoryId || null}
                onChange={(primaryCategoryId) =>
                  setForm((s) => ({
                    ...s,
                    primaryCategoryId,
                    categoryIds: Array.from(new Set([...s.categoryIds, primaryCategoryId])),
                  }))
                }
                onClear={() => setForm((s) => ({ ...s, primaryCategoryId: "" }))}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                placeholder="انتخاب دسته‌بندی اصلی…"
              />
            </div>
            <div className="space-y-1.5">
              <Label>وضعیت محصول</Label>
              <SearchableSelect<number>
                value={form.status}
                onChange={(status) => setForm((s) => ({ ...s, status: status as ProductStatus }))}
                options={Object.entries(PRODUCT_STATUS_META).map(([val, meta]) => ({
                  value: Number(val),
                  label: meta.label,
                }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>دسته‌بندی‌های مرتبط</Label>
            <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border p-2.5">
              {categories.map((cat) => (
                <label
                  key={cat.id}
                  className="inline-flex items-center gap-1.5 rounded-md border bg-muted/20 px-2.5 py-1 text-xs"
                >
                  <Checkbox
                    checked={form.categoryIds.includes(cat.id)}
                    onCheckedChange={(v) => toggleCategory(cat.id, Boolean(v))}
                  />
                  {cat.name}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-short-desc">توضیح کوتاه</Label>
            <Input
              id="p-short-desc"
              value={form.shortDescription}
              onChange={(e) => setForm((s) => ({ ...s, shortDescription: e.target.value }))}
              maxLength={1000}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-full-desc">توضیحات کامل</Label>
            <textarea
              id="p-full-desc"
              rows={4}
              value={form.fullDescription}
              onChange={(e) => setForm((s) => ({ ...s, fullDescription: e.target.value }))}
              className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-tags">برچسب‌ها (با کاما جدا کنید)</Label>
            <Input
              id="p-tags"
              value={form.tagsText}
              onChange={(e) => setForm((s) => ({ ...s, tagsText: e.target.value }))}
              placeholder="بی‌سیم، مجاز، صنعتی..."
            />
          </div>

          <div className="flex flex-wrap gap-4 rounded-lg border bg-muted/20 p-3 text-sm">
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isPublished}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isPublished: Boolean(v) }))}
              />
              منتشر شده در فروشگاه
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isFeatured}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isFeatured: Boolean(v) }))}
              />
              محصول ویژه
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isNew}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isNew: Boolean(v) }))}
              />
              محصول جدید
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isPhysical}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isPhysical: Boolean(v) }))}
              />
              کالای فیزیکی (نیاز به ارسال)
            </label>
          </div>
        </TabsContent>

        <TabsContent value="pricing" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-selling">
                قیمت فروش <span className="text-destructive">*</span>
              </Label>
              <Input
                id="p-selling"
                type="number"
                min={0}
                value={form.sellingPrice}
                onChange={(e) => setForm((s) => ({ ...s, sellingPrice: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-original">قیمت اصلی (خط‌خورده)</Label>
              <Input
                id="p-original"
                type="number"
                min={0}
                value={form.originalPrice}
                onChange={(e) => setForm((s) => ({ ...s, originalPrice: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-discounted">قیمت با تخفیف</Label>
              <Input
                id="p-discounted"
                type="number"
                min={0}
                value={form.discountedPrice}
                onChange={(e) => setForm((s) => ({ ...s, discountedPrice: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>شروع تخفیف</Label>
              <DateTimePicker
                value={form.discountStartAtUtc || null}
                onChange={(v) => setForm((s) => ({ ...s, discountStartAtUtc: v ?? "" }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>پایان تخفیف</Label>
              <DateTimePicker
                value={form.discountEndAtUtc || null}
                onChange={(v) => setForm((s) => ({ ...s, discountEndAtUtc: v ?? "" }))}
              />
            </div>
          </div>

          {!product ? (
            <div className="grid gap-4 rounded-lg border bg-muted/20 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-stock">موجودی اولیه انبار</Label>
                <Input
                  id="p-stock"
                  type="number"
                  min={0}
                  value={form.initialStock}
                  onChange={(e) => setForm((s) => ({ ...s, initialStock: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-threshold">حداقل آستانه هشدار موجودی</Label>
                <Input
                  id="p-threshold"
                  type="number"
                  min={0}
                  value={form.minimumStockThreshold}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, minimumStockThreshold: e.target.value }))
                  }
                />
              </div>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
              موجودی کالا پس از ایجاد از طریق بخش «موجودی انبار» قابل تعدیل و ثبت گردش کالا است.
            </p>
          )}
        </TabsContent>

        <TabsContent value="media" className="space-y-4">
          <ImageUploadField
            id="p-main-img"
            label="تصویر اصلی محصول"
            value={form.mainImageUrl}
            onChange={(mainImageUrl) => setForm((s) => ({ ...s, mainImageUrl }))}
            category="products"
          />

          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <Label>گالری تصاویر محصول</Label>
              <Button type="button" variant="outline" size="sm" onClick={addGalleryImage}>
                <Plus className="size-3.5" aria-hidden />
                افزودن تصویر به گالری
              </Button>
            </div>

            {form.images.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                هنوز تصویری به گالری اضافه نشده است.
              </p>
            ) : (
              <div className="space-y-3">
                {form.images.map((img, index) => (
                  <div
                    key={index}
                    className="space-y-2 rounded-lg border bg-muted/20 p-3"
                  >
                    <ImageUploadField
                      id={`p-gallery-${index}`}
                      label={`تصویر ${index + 1}`}
                      value={img.imageUrl}
                      onChange={(imageUrl) => updateGalleryImage(index, { imageUrl })}
                      category="products"
                    />
                    <div className="grid items-center gap-2 sm:grid-cols-12">
                      <Input
                        className="sm:col-span-6"
                        placeholder="متن جایگزین (Alt)"
                        value={img.altText ?? ""}
                        onChange={(e) => updateGalleryImage(index, { altText: e.target.value })}
                      />
                      <Input
                        className="sm:col-span-2"
                        type="number"
                        placeholder="ترتیب"
                        value={img.displayOrder}
                        onChange={(e) =>
                          updateGalleryImage(index, {
                            displayOrder: Number(e.target.value) || 0,
                          })
                        }
                      />
                      <label className="flex items-center gap-1.5 text-xs sm:col-span-3">
                        <Checkbox
                          checked={img.isMain}
                          onCheckedChange={(v) =>
                            updateGalleryImage(index, { isMain: Boolean(v) })
                          }
                        />
                        تصویر شاخص
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive sm:col-span-1"
                        onClick={() => removeGalleryImage(index)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="seo" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="p-weight">وزن (گرم)</Label>
              <Input
                id="p-weight"
                type="number"
                value={form.weightGrams}
                onChange={(e) => setForm((s) => ({ ...s, weightGrams: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-len">طول (سانتی‌متر)</Label>
              <Input
                id="p-len"
                type="number"
                value={form.lengthCm}
                onChange={(e) => setForm((s) => ({ ...s, lengthCm: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-wid">عرض (سانتی‌متر)</Label>
              <Input
                id="p-wid"
                type="number"
                value={form.widthCm}
                onChange={(e) => setForm((s) => ({ ...s, widthCm: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-hei">ارتفاع (سانتی‌متر)</Label>
              <Input
                id="p-hei"
                type="number"
                value={form.heightCm}
                onChange={(e) => setForm((s) => ({ ...s, heightCm: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-seo-title">عنوان سئو</Label>
              <Input
                id="p-seo-title"
                value={form.seoTitle}
                onChange={(e) => setForm((s) => ({ ...s, seoTitle: e.target.value }))}
                maxLength={200}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-seo-kw">کلمات کلیدی سئو</Label>
              <Input
                id="p-seo-kw"
                value={form.seoKeywords}
                onChange={(e) => setForm((s) => ({ ...s, seoKeywords: e.target.value }))}
                maxLength={300}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-seo-desc">توضیحات متا (SEO)</Label>
              <textarea
                id="p-seo-desc"
                rows={3}
                value={form.seoDescription}
                onChange={(e) => setForm((s) => ({ ...s, seoDescription: e.target.value }))}
                maxLength={500}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-2 border-t pt-3">
        <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>
          انصراف
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {product ? "ذخیره تغییرات محصول" : "ایجاد محصول"}
        </Button>
      </div>
    </form>
  );
}
