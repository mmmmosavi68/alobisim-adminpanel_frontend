import {
  ChevronDown,
  ChevronLeft,
  FolderTree,
  Layers,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { ImageUploadField, resolveMediaUrl } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createCategory,
  deleteCategory,
  getCategoryAttributes,
  getCategoryById,
  listAttributes,
  listCategories,
  listCategoriesTree,
  setCategoryAttributes,
  updateCategory,
} from "@/services/catalog.service";
import { getStorefrontHome, setCategoryFeatured } from "@/services/content.service";
import type {
  CategoryDto,
  CategoryTreeDto,
  CreateCategoryDto,
  SetCategoryAttributeItemDto,
} from "@/types/ecommerce";

const INITIAL_FORM: CreateCategoryDto = {
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  parentId: null,
  displayOrder: 0,
  isActive: true,
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
};

export function CategoriesPage() {
  const { formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const { allowed: canTree } = usePermission("AdminCategories", "GetTree");
  const { allowed: canSetAttrs } = usePermission("AdminCategories", "SetAttributes");

  const [viewMode, setViewMode] = useState<"tree" | "table">("tree");
  const { data: flatCategories, loading, failed, reload } = useRemoteData(
    "categories-flat",
    listCategories,
  );
  const treeData = useRemoteData(
    canTree ? "categories-tree" : null,
    listCategoriesTree,
  );
  const homeData = useRemoteData("categories-featured-ids", getStorefrontHome);
  const featuredIds = new Set(homeData.data?.featuredCategoryIds ?? []);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryDto | null>(null);
  const [form, setForm] = useState<CreateCategoryDto>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryDto | null>(null);

  // Category Attributes dialog
  const [attrTarget, setAttrTarget] = useState<CategoryDto | null>(null);
  const [attrItems, setAttrItems] = useState<SetCategoryAttributeItemDto[]>([]);
  const [attrLoading, setAttrLoading] = useState(false);
  const [attrSaving, setAttrSaving] = useState(false);

  const allAttributes = useRemoteData(
    canSetAttrs ? "categories-all-attributes" : null,
    listAttributes,
  );

  function reloadAll() {
    reload();
    if (canTree) treeData.reload();
  }

  function openCreate(parentId: string | null = null) {
    setEditing(null);
    setForm({ ...INITIAL_FORM, parentId });
    setFormError(null);
    setFormOpen(true);
  }

  async function openEdit(catId: string) {
    setFormError(null);
    try {
      const detail = await getCategoryById(catId);
      setEditing(detail);
      setForm({
        name: detail.name,
        slug: detail.slug ?? "",
        description: detail.description ?? "",
        imageUrl: detail.imageUrl ?? "",
        parentId: detail.parentId ?? null,
        displayOrder: detail.displayOrder,
        isActive: detail.isActive,
        seoTitle: detail.seoTitle ?? "",
        seoDescription: detail.seoDescription ?? "",
        seoKeywords: detail.seoKeywords ?? "",
      });
      setFormOpen(true);
    } catch (error) {
      notifyError(error);
    }
  }

  async function openAttributesDialog(cat: CategoryDto) {
    setAttrTarget(cat);
    setAttrLoading(true);
    try {
      const existing = await getCategoryAttributes(cat.id);
      setAttrItems(
        existing.map((a) => ({
          attributeId: a.attributeId,
          isRequired: a.isRequired,
          displayOrder: a.displayOrder,
        })),
      );
    } catch (error) {
      notifyError(error);
      setAttrItems([]);
    } finally {
      setAttrLoading(false);
    }
  }

  function toggleCategoryAttr(attributeId: string, checked: boolean) {
    setAttrItems((prev) => {
      if (checked) {
        if (prev.some((x) => x.attributeId === attributeId)) return prev;
        return [...prev, { attributeId, isRequired: false, displayOrder: prev.length + 1 }];
      }
      return prev.filter((x) => x.attributeId !== attributeId);
    });
  }

  async function saveCategoryAttrs() {
    if (!attrTarget) return;
    setAttrSaving(true);
    try {
      await setCategoryAttributes(attrTarget.id, attrItems);
      toast.success("ویژگی‌های دسته‌بندی ذخیره شد.");
      setAttrTarget(null);
    } catch (error) {
      notifyError(error);
    } finally {
      setAttrSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) {
      setFormError("نام دسته‌بندی الزامی است.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: CreateCategoryDto = {
        ...form,
        name: form.name.trim(),
        slug: form.slug?.trim() || null,
        description: form.description?.trim() || null,
        imageUrl: form.imageUrl?.trim() || null,
        parentId: form.parentId || null,
        seoTitle: form.seoTitle?.trim() || null,
        seoDescription: form.seoDescription?.trim() || null,
        seoKeywords: form.seoKeywords?.trim() || null,
      };
      if (editing) {
        await updateCategory(editing.id, payload);
        toast.success("دسته‌بندی ویرایش شد.");
      } else {
        await createCategory(payload);
        toast.success("دسته‌بندی جدید ایجاد شد.");
      }
      setFormOpen(false);
      reloadAll();
    } catch (error) {
      setFormError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteCategory(deleteTarget.id);
    toast.success("دسته‌بندی حذف شد.");
    setDeleteTarget(null);
    reloadAll();
  }

  async function toggleFeatured(id: string) {
    try {
      const next = !featuredIds.has(id);
      await setCategoryFeatured(id, next);
      toast.success(next ? "دسته‌بندی به منتخب‌ها اضافه شد." : "دسته‌بندی از منتخب‌ها حذف شد.");
      homeData.reload();
    } catch (error) {
      notifyError(error);
    }
  }

  const columns: DataTableColumn<CategoryDto>[] = [
    {
      id: "name",
      header: "عنوان دسته‌بندی",
      cell: (row) => (
        <div className="flex items-center gap-3">
          {row.imageUrl ? (
            <img
              src={resolveMediaUrl(row.imageUrl)}
              alt={row.name}
              className="size-9 rounded-lg border object-cover"
            />
          ) : (
            <span className="grid size-9 place-items-center rounded-lg border bg-muted text-muted-foreground">
              <Layers className="size-4" aria-hidden />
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
      id: "parent",
      header: "دسته والد",
      hideOnMobile: true,
      cell: (row) => row.parentName || <span className="text-muted-foreground">دسته اصلی</span>,
    },
    {
      id: "order",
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

  function renderTreeNodes(nodes: CategoryTreeDto[], depth = 0) {
    return nodes.map((node) => {
      const hasChildren = node.children.length > 0;
      const isExpanded = expanded[node.id] ?? depth === 0;
      const flatMatch = flatCategories?.find((c) => c.id === node.id) ?? {
        id: node.id,
        name: node.name,
        slug: node.slug,
        imageUrl: node.imageUrl,
        parentId: node.parentId,
        displayOrder: node.displayOrder,
        isActive: node.isActive,
      };

      return (
        <div key={node.id} className="space-y-1">
          <div
            className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2 hover:bg-accent/30"
            style={{ marginInlineStart: `${depth * 22}px` }}
          >
            {hasChildren ? (
              <button
                type="button"
                onClick={() => setExpanded((p) => ({ ...p, [node.id]: !isExpanded }))}
                className="grid size-7 shrink-0 place-items-center rounded-md hover:bg-muted"
              >
                {isExpanded ? (
                  <ChevronDown className="size-4" aria-hidden />
                ) : (
                  <ChevronLeft className="size-4 ltr:rotate-180" aria-hidden />
                )}
              </button>
            ) : (
              <span className="size-7 shrink-0" />
            )}

            {node.imageUrl ? (
              <img
                src={resolveMediaUrl(node.imageUrl)}
                alt={node.name}
                className="size-8 rounded border object-cover"
              />
            ) : (
              <FolderTree className="size-4 text-primary" aria-hidden />
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate font-medium text-sm">{node.name}</span>
                <StatusBadge active={node.isActive} />
              </div>
              <p className="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
                /{node.slug}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <Can controller="AdminFeatured" action="SetCategory">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void toggleFeatured(node.id)}
                  title="دسته‌بندی منتخب"
                >
                  <Star
                    className={
                      featuredIds.has(node.id)
                        ? "size-4 fill-warning text-warning"
                        : "size-4 text-muted-foreground"
                    }
                    aria-hidden
                  />
                </Button>
              </Can>
              <Can controller="AdminCategories" action="Create">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => openCreate(node.id)}
                  title="افزودن زیردسته"
                >
                  <Plus className="size-4" aria-hidden />
                </Button>
              </Can>
              {canSetAttrs ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void openAttributesDialog(flatMatch)}
                  title="ویژگی‌های فنی دسته"
                >
                  <ListChecks className="size-4 text-primary" aria-hidden />
                </Button>
              ) : null}
              <Can controller="AdminCategories" action="Update">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void openEdit(node.id)}
                  title="ویرایش"
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
              </Can>
              <Can controller="AdminCategories" action="Delete">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(flatMatch)}
                  title="حذف"
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </Can>
            </div>
          </div>
          {hasChildren && isExpanded ? renderTreeNodes(node.children, depth + 1) : null}
        </div>
      );
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت دسته‌بندی‌ها"
        description="ساختار درختی دسته‌بندی محصولات و تعیین ویژگی‌های فنی هر دسته‌بندی"
        crumbs={[{ label: "مدیریت دسته‌بندی‌ها" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canTree ? (
              <Tabs
                value={viewMode}
                onValueChange={(v) => setViewMode(v as "tree" | "table")}
              >
                <TabsList>
                  <TabsTrigger value="tree">نمای درختی</TabsTrigger>
                  <TabsTrigger value="table">جدول</TabsTrigger>
                </TabsList>
              </Tabs>
            ) : null}
            <Can controller="AdminCategories" action="Create">
              <Button onClick={() => openCreate(null)}>
                <Plus className="size-4" aria-hidden />
                افزودن دسته‌بندی
              </Button>
            </Can>
          </div>
        }
      />

      {viewMode === "tree" && canTree ? (
        <section className="surface space-y-2 p-4">
          {treeData.loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (treeData.data ?? []).length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              دسته‌بندی ثبت نشده است.
            </p>
          ) : (
            renderTreeNodes(treeData.data ?? [])
          )}
        </section>
      ) : (
        <DataTable
          columns={columns}
          rows={flatCategories}
          getRowId={(r) => r.id}
          caption="فهرست دسته‌بندی‌ها"
          loading={loading}
          failed={failed}
          onRetry={reloadAll}
          searchText={(r) => [r.name, r.slug, r.parentName]}
          actions={(row) => (
            <div className="inline-flex items-center gap-1">
              <Can controller="AdminFeatured" action="SetCategory">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void toggleFeatured(row.id)}
                  title="دسته‌بندی منتخب"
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
              {canSetAttrs ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void openAttributesDialog(row)}
                  title="تعیین ویژگی‌ها"
                >
                  <ListChecks className="size-4 text-primary" aria-hidden />
                </Button>
              ) : null}
              <Can controller="AdminCategories" action="Update">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void openEdit(row.id)}
                  title="ویرایش"
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
              </Can>
              <Can controller="AdminCategories" action="Delete">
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
            icon: <Layers className="size-5" aria-hidden />,
            title: "دسته‌بندی ثبت نشده است",
            description: "برای دسته‌بندی محصولات، یک دسته ایجاد کنید.",
          }}
        />
      )}

      {/* Create / Edit Category */}
      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
        title={editing ? `ویرایش دسته‌بندی «${editing.name}»` : "افزودن دسته‌بندی جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">
                عنوان دسته‌بندی <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                maxLength={150}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-slug">نامک (Slug)</Label>
              <Input
                id="cat-slug"
                dir="ltr"
                value={form.slug ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))}
                maxLength={180}
              />
            </div>
            <div className="space-y-1.5">
              <Label>دسته‌بندی والد</Label>
              <SearchableSelect<string>
                value={form.parentId ?? null}
                onChange={(parentId) => setForm((s) => ({ ...s, parentId }))}
                onClear={() => setForm((s) => ({ ...s, parentId: null }))}
                options={(flatCategories ?? [])
                  .filter((c) => c.id !== editing?.id)
                  .map((c) => ({ value: c.id, label: c.name }))}
                placeholder="بدون والد (دسته‌بندی اصلی)"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-order">ترتیب نمایش</Label>
              <Input
                id="cat-order"
                type="number"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="cat-image"
                label="تصویر دسته‌بندی"
                value={form.imageUrl ?? ""}
                onChange={(imageUrl) => setForm((s) => ({ ...s, imageUrl }))}
                category="categories"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cat-desc">توضیحات</Label>
              <textarea
                id="cat-desc"
                rows={3}
                value={form.description ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                maxLength={2000}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-seo-title">عنوان سئو</Label>
              <Input
                id="cat-seo-title"
                value={form.seoTitle ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, seoTitle: e.target.value }))}
                maxLength={200}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-seo-keywords">کلمات کلیدی سئو</Label>
              <Input
                id="cat-seo-keywords"
                value={form.seoKeywords ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, seoKeywords: e.target.value }))}
                maxLength={300}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cat-seo-desc">توضیحات سئو</Label>
              <Input
                id="cat-seo-desc"
                value={form.seoDescription ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, seoDescription: e.target.value }))}
                maxLength={500}
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              دسته‌بندی فعال باشد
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
              {editing ? "ذخیره تغییرات" : "ایجاد دسته‌بندی"}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Category Attributes Assignment Dialog */}
      <FormDialog
        open={attrTarget !== null}
        onOpenChange={(open) => {
          if (!attrSaving && !open) setAttrTarget(null);
        }}
        title={`ویژگی‌های فنی «${attrTarget?.name ?? ""}»`}
        description="ویژگی‌های فنی مرتبط با این دسته‌بندی را انتخاب و اولویت آن‌ها را تنظیم کنید."
        size="lg"
      >
        {attrLoading || allAttributes.loading ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="max-h-96 space-y-2 overflow-y-auto rounded-lg border p-3">
              {(allAttributes.data ?? []).map((attr) => {
                const selected = attrItems.find((x) => x.attributeId === attr.id);
                return (
                  <div
                    key={attr.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 p-2.5"
                  >
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <Checkbox
                        checked={Boolean(selected)}
                        onCheckedChange={(v) => toggleCategoryAttr(attr.id, Boolean(v))}
                      />
                      <span>{attr.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">({attr.code})</span>
                    </label>
                    {selected ? (
                      <div className="flex items-center gap-3 text-xs">
                        <label className="flex items-center gap-1.5">
                          <Checkbox
                            checked={selected.isRequired}
                            onCheckedChange={(v) =>
                              setAttrItems((prev) =>
                                prev.map((item) =>
                                  item.attributeId === attr.id
                                    ? { ...item, isRequired: Boolean(v) }
                                    : item,
                                ),
                              )
                            }
                          />
                          اجباری
                        </label>
                        <Input
                          type="number"
                          className="h-8 w-20"
                          value={selected.displayOrder}
                          onChange={(e) =>
                            setAttrItems((prev) =>
                              prev.map((item) =>
                                item.attributeId === attr.id
                                  ? { ...item, displayOrder: Number(e.target.value) || 0 }
                                  : item,
                              ),
                            )
                          }
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={attrSaving}
                onClick={() => setAttrTarget(null)}
              >
                انصراف
              </Button>
              <Button
                type="button"
                disabled={attrSaving}
                onClick={() => void saveCategoryAttrs()}
              >
                {attrSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                ذخیره ویژگی‌ها
              </Button>
            </div>
          </div>
        )}
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف دسته‌بندی"
        description={`آیا از حذف دسته‌بندی «${deleteTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={handleDelete}
      />
    </div>
  );
}
