import { FolderOpen, Loader2, Newspaper, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createArticle,
  createArticleCategory,
  deleteArticle,
  deleteArticleCategory,
  getArticleById,
  listArticleCategories,
  listArticles,
  updateArticle,
  updateArticleCategory,
} from "@/services/content.service";
import type {
  ArticleCategoryDto,
  ArticleDto,
  CreateArticleCategoryDto,
  CreateArticleDto,
} from "@/types/ecommerce";

const INITIAL_ARTICLE: CreateArticleDto = {
  articleCategoryId: null,
  title: "",
  slug: "",
  summary: "",
  content: "",
  coverImageUrl: "",
  authorName: "",
  isPublished: true,
  seoTitle: "",
  seoDescription: "",
};

const INITIAL_CAT: CreateArticleCategoryDto = {
  name: "",
  slug: "",
  description: "",
  displayOrder: 0,
};

export function ArticlesPage() {
  const { formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [catFilter, setCatFilter] = useState("");

  const articlesData = useRemoteData(
    `articles:${page}:${debouncedSearch}:${catFilter}`,
    (signal) =>
      listArticles(
        {
          page,
          pageSize: 20,
          search: debouncedSearch || undefined,
          categoryId: catFilter || undefined,
        },
        signal,
      ),
  );
  const categoriesData = useRemoteData("article-categories", listArticleCategories);

  // Article form
  const [artOpen, setArtOpen] = useState(false);
  const [editingArt, setEditingArt] = useState<ArticleDto | null>(null);
  const [artForm, setArtForm] = useState<CreateArticleDto>(INITIAL_ARTICLE);
  const [artSaving, setArtSaving] = useState(false);
  const [artError, setArtError] = useState<string | null>(null);
  const [deleteArtTarget, setDeleteArtTarget] = useState<ArticleDto | null>(null);

  // Category form
  const [catOpen, setCatOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ArticleCategoryDto | null>(null);
  const [catForm, setCatForm] = useState<CreateArticleCategoryDto>(INITIAL_CAT);
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);
  const [deleteCatTarget, setDeleteCatTarget] = useState<ArticleCategoryDto | null>(null);

  function openCreateArt() {
    setEditingArt(null);
    setArtForm(INITIAL_ARTICLE);
    setArtError(null);
    setArtOpen(true);
  }

  async function openEditArt(row: ArticleDto) {
    setArtError(null);
    try {
      const detail = await getArticleById(row.id);
      setEditingArt(detail);
      setArtForm({
        articleCategoryId: detail.articleCategoryId ?? null,
        title: detail.title,
        slug: detail.slug ?? "",
        summary: detail.summary ?? "",
        content: detail.content ?? "",
        coverImageUrl: detail.coverImageUrl ?? "",
        authorName: detail.authorName ?? "",
        isPublished: detail.isPublished,
        seoTitle: detail.seoTitle ?? "",
        seoDescription: detail.seoDescription ?? "",
      });
      setArtOpen(true);
    } catch (err) {
      notifyError(err);
    }
  }

  async function saveArt(event: FormEvent) {
    event.preventDefault();
    if (!artForm.title.trim()) {
      setArtError("عنوان مقاله الزامی است.");
      return;
    }
    setArtSaving(true);
    setArtError(null);
    try {
      const payload: CreateArticleDto = {
        ...artForm,
        title: artForm.title.trim(),
        slug: artForm.slug?.trim() || null,
        summary: artForm.summary?.trim() || null,
        content: artForm.content?.trim() || null,
        coverImageUrl: artForm.coverImageUrl?.trim() || null,
        authorName: artForm.authorName?.trim() || null,
        seoTitle: artForm.seoTitle?.trim() || null,
        seoDescription: artForm.seoDescription?.trim() || null,
      };
      if (editingArt) {
        await updateArticle(editingArt.id, payload);
        toast.success("مقاله ویرایش شد.");
      } else {
        await createArticle(payload);
        toast.success("مقاله جدید ایجاد شد.");
      }
      setArtOpen(false);
      articlesData.reload();
    } catch (err) {
      setArtError(errorText(err));
    } finally {
      setArtSaving(false);
    }
  }

  function openCreateCat() {
    setEditingCat(null);
    setCatForm(INITIAL_CAT);
    setCatError(null);
    setCatOpen(true);
  }

  function openEditCat(row: ArticleCategoryDto) {
    setEditingCat(row);
    setCatForm({
      name: row.name,
      slug: row.slug ?? "",
      description: row.description ?? "",
      displayOrder: row.displayOrder,
    });
    setCatError(null);
    setCatOpen(true);
  }

  async function saveCat(event: FormEvent) {
    event.preventDefault();
    if (!catForm.name.trim()) {
      setCatError("عنوان دسته‌بندی الزامی است.");
      return;
    }
    setCatSaving(true);
    setCatError(null);
    try {
      const payload: CreateArticleCategoryDto = {
        ...catForm,
        name: catForm.name.trim(),
        slug: catForm.slug?.trim() || null,
        description: catForm.description?.trim() || null,
      };
      if (editingCat) {
        await updateArticleCategory(editingCat.id, payload);
        toast.success("دسته‌بندی مقاله ویرایش شد.");
      } else {
        await createArticleCategory(payload);
        toast.success("دسته‌بندی مقاله ایجاد شد.");
      }
      setCatOpen(false);
      categoriesData.reload();
    } catch (err) {
      setCatError(errorText(err));
    } finally {
      setCatSaving(false);
    }
  }

  const artColumns: DataTableColumn<ArticleDto>[] = [
    {
      id: "title",
      header: "عنوان مقاله",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.title}</p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            /{row.slug}
          </p>
        </div>
      ),
    },
    {
      id: "category",
      header: "دسته‌بندی",
      hideOnMobile: true,
      cell: (row) => row.categoryName || "—",
    },
    {
      id: "author",
      header: "نویسنده",
      hideOnMobile: true,
      cell: (row) => row.authorName || "—",
    },
    {
      id: "views",
      header: "بازدید",
      hideOnMobile: true,
      cell: (row) => <span className="tabular-nums">{formatNumber(row.viewCount)}</span>,
    },
    {
      id: "published",
      header: "انتشار",
      cell: (row) => (
        <StatusBadge active={row.isPublished} activeLabel="منتشرشده" inactiveLabel="پیش‌نویس" />
      ),
    },
    {
      id: "date",
      header: "تاریخ",
      hideOnMobile: true,
      cell: (row) => <DateDisplay value={row.publishedAtUtc} mode="date" className="text-xs" />,
    },
  ];

  const catColumns: DataTableColumn<ArticleCategoryDto>[] = [
    { id: "name", header: "نام دسته‌بندی", cell: (r) => <span className="font-medium">{r.name}</span> },
    {
      id: "slug",
      header: "نامک",
      cell: (r) => (
          <span dir="ltr" className="font-mono text-xs text-muted-foreground">
            {r.slug}
          </span>
        ),
    },
    {
      id: "order",
      header: "ترتیب",
      cell: (r) => <span className="tabular-nums">{formatNumber(r.displayOrder)}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت مقالات و مجله تخصصی"
        description="انتشار مقالات آموزشی، راهنمای خرید تجهیزات مخابراتی و مدیریت دسته‌بندی مقالات"
        crumbs={[{ label: "مقالات" }]}
      />

      <Tabs defaultValue="articles" className="space-y-4">
        <TabsList>
          <TabsTrigger value="articles">
            <Newspaper className="me-1.5 size-4" aria-hidden />
            مقالات
          </TabsTrigger>
          <TabsTrigger value="categories">
            <FolderOpen className="me-1.5 size-4" aria-hidden />
            دسته‌بندی مقالات
          </TabsTrigger>
        </TabsList>

        <TabsContent value="articles">
          <DataTable
            columns={artColumns}
            rows={articlesData.data?.items}
            getRowId={(r) => r.id}
            caption="فهرست مقالات"
            loading={articlesData.loading}
            failed={articlesData.failed}
            onRetry={articlesData.reload}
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
                  value={catFilter || null}
                  onChange={(v) => {
                    setCatFilter(v);
                    setPage(1);
                  }}
                  onClear={() => {
                    setCatFilter("");
                    setPage(1);
                  }}
                  options={(categoriesData.data ?? []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                  placeholder="همه دسته‌ها"
                  className="w-44"
                />
                <Can controller="AdminArticles" action="Create">
                  <Button size="sm" onClick={openCreateArt}>
                    <Plus className="size-4" aria-hidden />
                    نوشتن مقاله
                  </Button>
                </Can>
              </>
            }
            serverPagination={
              articlesData.data
                ? {
                    page: articlesData.data.pageNumber,
                    pageSize: articlesData.data.pageSize,
                    total: articlesData.data.totalCount,
                    onPageChange: setPage,
                  }
                : undefined
            }
            actions={(row) => (
              <div className="inline-flex items-center gap-1">
                <Can controller="AdminArticles" action="Update">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void openEditArt(row)}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                </Can>
                <Can controller="AdminArticles" action="Delete">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    onClick={() => setDeleteArtTarget(row)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </Can>
              </div>
            )}
            empty={{
              icon: <Newspaper className="size-5" aria-hidden />,
              title: "مقاله‌ای ثبت نشده است",
              description: "اولین مقاله مجله تخصصی الو بی‌سیم را منتشر کنید.",
            }}
          />
        </TabsContent>

        <TabsContent value="categories">
          <DataTable
            columns={catColumns}
            rows={categoriesData.data}
            getRowId={(r) => r.id}
            caption="دسته‌بندی مقالات"
            loading={categoriesData.loading}
            failed={categoriesData.failed}
            onRetry={categoriesData.reload}
            searchText={(r) => [r.name, r.slug]}
            toolbar={
              <Can controller="AdminArticles" action="CreateCategory">
                <Button size="sm" onClick={openCreateCat}>
                  <Plus className="size-4" aria-hidden />
                  افزودن دسته‌بندی
                </Button>
              </Can>
            }
            actions={(row) => (
              <div className="inline-flex items-center gap-1">
                <Can controller="AdminArticles" action="UpdateCategory">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEditCat(row)}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Button>
                </Can>
                <Can controller="AdminArticles" action="DeleteCategory">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    onClick={() => setDeleteCatTarget(row)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </Can>
              </div>
            )}
            empty={{
              icon: <FolderOpen className="size-5" aria-hidden />,
              title: "دسته‌بندی ثبت نشده است",
              description: "برای دسته‌بندی مقالات، یک مورد اضافه کنید.",
            }}
          />
        </TabsContent>
      </Tabs>

      {/* Article Dialog */}
      <FormDialog
        open={artOpen}
        onOpenChange={(open) => {
          if (!artSaving) setArtOpen(open);
        }}
        title={editingArt ? `ویرایش مقاله «${editingArt.title}»` : "ایجاد مقاله جدید"}
        size="2xl"
      >
        <form onSubmit={(e) => void saveArt(e)} className="space-y-4">
          <FormAlert message={artError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان مقاله *</Label>
              <Input
                value={artForm.title}
                onChange={(e) => setArtForm((s) => ({ ...s, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>نامک (Slug)</Label>
              <Input
                dir="ltr"
                value={artForm.slug ?? ""}
                onChange={(e) => setArtForm((s) => ({ ...s, slug: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>دسته‌بندی مقاله</Label>
              <SearchableSelect<string>
                value={artForm.articleCategoryId ?? null}
                onChange={(articleCategoryId) =>
                  setArtForm((s) => ({ ...s, articleCategoryId }))
                }
                onClear={() => setArtForm((s) => ({ ...s, articleCategoryId: null }))}
                options={(categoriesData.data ?? []).map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                placeholder="انتخاب دسته‌بندی…"
              />
            </div>
            <div className="space-y-1.5">
              <Label>نویسنده</Label>
              <Input
                value={artForm.authorName ?? ""}
                onChange={(e) => setArtForm((s) => ({ ...s, authorName: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="art-cover"
                label="تصویر شاخص مقاله"
                value={artForm.coverImageUrl ?? ""}
                onChange={(coverImageUrl) => setArtForm((s) => ({ ...s, coverImageUrl }))}
                category="articles"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>خلاصه مقاله</Label>
              <Input
                value={artForm.summary ?? ""}
                onChange={(e) => setArtForm((s) => ({ ...s, summary: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>متن کامل مقاله</Label>
              <textarea
                rows={8}
                value={artForm.content ?? ""}
                onChange={(e) => setArtForm((s) => ({ ...s, content: e.target.value }))}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <div className="space-y-1.5">
              <Label>عنوان سئو</Label>
              <Input
                value={artForm.seoTitle ?? ""}
                onChange={(e) => setArtForm((s) => ({ ...s, seoTitle: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>توضیحات سئو</Label>
              <Input
                value={artForm.seoDescription ?? ""}
                onChange={(e) => setArtForm((s) => ({ ...s, seoDescription: e.target.value }))}
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={artForm.isPublished}
                onCheckedChange={(v) => setArtForm((s) => ({ ...s, isPublished: Boolean(v) }))}
              />
              منتشر شود
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setArtOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={artSaving}>
              {artSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره مقاله
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Category Dialog */}
      <FormDialog
        open={catOpen}
        onOpenChange={(open) => {
          if (!catSaving) setCatOpen(open);
        }}
        title={editingCat ? "ویرایش دسته‌بندی مقاله" : "افزودن دسته‌بندی مقاله"}
      >
        <form onSubmit={(e) => void saveCat(e)} className="space-y-4">
          <FormAlert message={catError} />
          <div className="space-y-1.5">
            <Label>نام دسته‌بندی *</Label>
            <Input
              value={catForm.name}
              onChange={(e) => setCatForm((s) => ({ ...s, name: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>نامک (Slug)</Label>
            <Input
              dir="ltr"
              value={catForm.slug ?? ""}
              onChange={(e) => setCatForm((s) => ({ ...s, slug: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>ترتیب نمایش</Label>
            <Input
              type="number"
              value={catForm.displayOrder}
              onChange={(e) =>
                setCatForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>توضیحات</Label>
            <Input
              value={catForm.description ?? ""}
              onChange={(e) => setCatForm((s) => ({ ...s, description: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCatOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={catSaving}>
              {catSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteArtTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteArtTarget(null);
        }}
        title="حذف مقاله"
        description={`آیا از حذف مقاله «${deleteArtTarget?.title ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteArtTarget) return;
          await deleteArticle(deleteArtTarget.id);
          toast.success("مقاله حذف شد.");
          setDeleteArtTarget(null);
          articlesData.reload();
        }}
      />

      <ConfirmDialog
        open={deleteCatTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteCatTarget(null);
        }}
        title="حذف دسته‌بندی مقاله"
        description={`آیا از حذف دسته‌بندی «${deleteCatTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteCatTarget) return;
          await deleteArticleCategory(deleteCatTarget.id);
          toast.success("دسته‌بندی حذف شد.");
          setDeleteCatTarget(null);
          categoriesData.reload();
        }}
      />
    </div>
  );
}
