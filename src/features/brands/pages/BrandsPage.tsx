import { BadgeCheck, Globe, Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { ImageUploadField, resolveMediaUrl } from "@/components/shared/image-upload-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createBrand,
  deleteBrand,
  getBrandById,
  listBrands,
  updateBrand,
} from "@/services/catalog.service";
import { getStorefrontHome, setBrandFeatured } from "@/services/content.service";
import type { BrandDto, CreateBrandDto } from "@/types/ecommerce";

const INITIAL_FORM: CreateBrandDto = {
  name: "",
  slug: "",
  logoUrl: "",
  description: "",
  websiteUrl: "",
  displayOrder: 0,
  isActive: true,
  seoTitle: "",
  seoDescription: "",
};

export function BrandsPage() {
  const { formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data, loading, failed, reload } = useRemoteData(
    `brands:${page}:${debouncedSearch}`,
    (signal) => listBrands({ page, pageSize: 20, search: debouncedSearch || undefined }, signal),
  );

  const homeData = useRemoteData("brands-featured-ids", getStorefrontHome);
  const featuredIds = new Set(homeData.data?.featuredBrandIds ?? []);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BrandDto | null>(null);
  const [form, setForm] = useState<CreateBrandDto>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BrandDto | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  async function openEdit(row: BrandDto) {
    setFormError(null);
    try {
      const detail = await getBrandById(row.id);
      setEditing(detail);
      setForm({
        name: detail.name,
        slug: detail.slug ?? "",
        logoUrl: detail.logoUrl ?? "",
        description: detail.description ?? "",
        websiteUrl: detail.websiteUrl ?? "",
        displayOrder: detail.displayOrder,
        isActive: detail.isActive,
        seoTitle: detail.seoTitle ?? "",
        seoDescription: detail.seoDescription ?? "",
      });
      setFormOpen(true);
    } catch (error) {
      notifyError(error);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) {
      setFormError("نام برند الزامی است.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: CreateBrandDto = {
        ...form,
        name: form.name.trim(),
        slug: form.slug?.trim() || null,
        logoUrl: form.logoUrl?.trim() || null,
        description: form.description?.trim() || null,
        websiteUrl: form.websiteUrl?.trim() || null,
        seoTitle: form.seoTitle?.trim() || null,
        seoDescription: form.seoDescription?.trim() || null,
      };
      if (editing) {
        await updateBrand(editing.id, payload);
        toast.success("برند با موفقیت ویرایش شد.");
      } else {
        await createBrand(payload);
        toast.success("برند جدید ایجاد شد.");
      }
      setFormOpen(false);
      reload();
    } catch (error) {
      setFormError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteBrand(deleteTarget.id);
    toast.success("برند حذف شد.");
    setDeleteTarget(null);
    reload();
  }

  async function toggleFeatured(brand: BrandDto) {
    try {
      const next = !featuredIds.has(brand.id);
      await setBrandFeatured(brand.id, next);
      toast.success(next ? "برند به منتخب‌ها اضافه شد." : "برند از منتخب‌ها حذف شد.");
      homeData.reload();
    } catch (error) {
      notifyError(error);
    }
  }

  const columns: DataTableColumn<BrandDto>[] = [
    {
      id: "brand",
      header: "برند",
      cell: (row) => (
        <div className="flex items-center gap-3">
          {row.logoUrl ? (
            <img
              src={resolveMediaUrl(row.logoUrl)}
              alt={row.name}
              className="size-9 rounded-lg border bg-background object-contain p-1"
            />
          ) : (
            <span className="grid size-9 place-items-center rounded-lg border bg-muted text-muted-foreground">
              <BadgeCheck className="size-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">{row.name}</p>
            <p className="truncate font-mono text-xs text-muted-foreground" dir="ltr">
              {row.slug}
            </p>
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      id: "websiteUrl",
      header: "وب‌سایت",
      hideOnMobile: true,
      cell: (row) =>
        row.websiteUrl ? (
          <a
            href={row.websiteUrl}
            target="_blank"
            rel="noreferrer"
            dir="ltr"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <Globe className="size-3.5" aria-hidden />
            {row.websiteUrl}
          </a>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "displayOrder",
      header: "ترتیب",
      cell: (row) => <span className="tabular-nums">{formatNumber(row.displayOrder)}</span>,
      sortValue: (row) => row.displayOrder,
    },
    {
      id: "isActive",
      header: "وضعیت",
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت برندها"
        description="ایجاد، ویرایش و مدیریت برندهای محصولات فروشگاه"
        crumbs={[{ label: "مدیریت برندها" }]}
        actions={
          <Can controller="AdminBrands" action="Create">
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              افزودن برند
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست برندها"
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
        actions={(row) => (
          <div className="inline-flex items-center gap-1">
            <Can controller="AdminFeatured" action="SetBrand">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => void toggleFeatured(row)}
                title={featuredIds.has(row.id) ? "حذف از منتخب‌ها" : "افزودن به منتخب‌ها"}
              >
                <Star
                  className={
                    featuredIds.has(row.id)
                      ? "size-4 fill-warning text-warning"
                      : "size-4 text-muted-foreground"
                  }
                  aria-hidden
                />
              </Button>
            </Can>
            <Can controller="AdminBrands" action="Update">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => void openEdit(row)}
                title="ویرایش"
              >
                <Pencil className="size-4" aria-hidden />
              </Button>
            </Can>
            <Can controller="AdminBrands" action="Delete">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleteTarget(row)}
                title="حذف"
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </Can>
          </div>
        )}
        empty={{
          icon: <BadgeCheck className="size-5" aria-hidden />,
          title: "برندی ثبت نشده است",
          description: "برای شروع، یک برند جدید اضافه کنید.",
        }}
      />

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
        title={editing ? `ویرایش برند «${editing.name}»` : "افزودن برند جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">
                نام برند <span className="text-destructive">*</span>
              </Label>
              <Input
                id="brand-name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                maxLength={150}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-slug">نامک (Slug)</Label>
              <Input
                id="brand-slug"
                dir="ltr"
                value={form.slug ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))}
                maxLength={180}
                placeholder="در صورت خالی بودن خودکار ساخته می‌شود"
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="brand-logo"
                label="لوگوی برند"
                value={form.logoUrl ?? ""}
                onChange={(logoUrl) => setForm((s) => ({ ...s, logoUrl }))}
                category="brands"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-website">وب‌سایت</Label>
              <Input
                id="brand-website"
                dir="ltr"
                value={form.websiteUrl ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, websiteUrl: e.target.value }))}
                maxLength={300}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-order">ترتیب نمایش</Label>
              <Input
                id="brand-order"
                type="number"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="brand-desc">توضیحات</Label>
              <textarea
                id="brand-desc"
                rows={3}
                value={form.description ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                maxLength={2000}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-seo-title">عنوان سئو</Label>
              <Input
                id="brand-seo-title"
                value={form.seoTitle ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, seoTitle: e.target.value }))}
                maxLength={200}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-seo-desc">توضیحات سئو</Label>
              <Input
                id="brand-seo-desc"
                value={form.seoDescription ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, seoDescription: e.target.value }))}
                maxLength={500}
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(checked) =>
                  setForm((s) => ({ ...s, isActive: Boolean(checked) }))
                }
              />
              برند فعال باشد
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setFormOpen(false)}
            >
              انصراف
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {editing ? "ذخیره تغییرات" : "ایجاد برند"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف برند"
        description={`آیا از حذف برند «${deleteTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف برند"
        onConfirm={handleDelete}
      />
    </div>
  );
}
