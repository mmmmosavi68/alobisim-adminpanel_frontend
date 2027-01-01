import { Eye, Package, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { resolveMediaUrl } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { PRODUCT_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  deleteProduct,
  getProductById,
  listBrands,
  listCategories,
  listProducts,
} from "@/services/catalog.service";
import {
  ProductStatus,
  type ProductDetailsDto,
  type ProductListDto,
} from "@/types/ecommerce";
import { ProductDetailsDialog } from "../components/product-details-dialog";
import { ProductFormDialog } from "../components/product-form-dialog";

export function ProductsPage() {
  const { locale, formatNumber } = useI18n();
  const { notifyError } = useApiError();

  const { allowed: canCategories } = usePermission("AdminCategories", "Get");
  const { allowed: canBrands } = usePermission("AdminBrands", "Get");
  const { allowed: canViewDetail } = usePermission("AdminProducts", "GetById");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [brandFilter, setBrandFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `products:${page}:${debouncedSearch}:${categoryFilter}:${brandFilter}:${statusFilter}`,
    (signal) =>
      listProducts(
        {
          pageNumber: page,
          pageSize: 20,
          search: debouncedSearch || undefined,
          categoryId: categoryFilter || undefined,
          brandId: brandFilter || undefined,
          status:
            statusFilter !== "all" ? (Number(statusFilter) as ProductStatus) : undefined,
        },
        signal,
      ),
  );

  const categoriesData = useRemoteData(
    canCategories ? "products-categories-opts" : null,
    listCategories,
  );
  const brandsData = useRemoteData(
    canBrands ? "products-brands-opts" : null,
    (signal) => listBrands({ page: 1, pageSize: 100 }, signal),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingDetail, setEditingDetail] = useState<ProductDetailsDto | null>(null);
  const [detailsProductId, setDetailsProductId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductListDto | null>(null);

  function openCreate() {
    setEditingDetail(null);
    setFormOpen(true);
  }

  async function openEdit(row: ProductListDto) {
    try {
      const detail = await getProductById(row.id);
      setEditingDetail(detail);
      setFormOpen(true);
    } catch (error) {
      notifyError(error);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteProduct(deleteTarget.id);
    toast.success("محصول حذف شد.");
    setDeleteTarget(null);
    reload();
  }

  const columns: DataTableColumn<ProductListDto>[] = [
    {
      id: "product",
      header: "محصول",
      cell: (row) => (
        <div className="flex items-center gap-3">
          {row.mainImageUrl ? (
            <img
              src={resolveMediaUrl(row.mainImageUrl)}
              alt={row.name}
              className="size-10 rounded-lg border object-cover"
            />
          ) : (
            <span className="grid size-10 place-items-center rounded-lg border bg-muted text-muted-foreground">
              <Package className="size-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate font-medium">{row.name}</p>
              {row.isFeatured ? (
                <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-hidden />
              ) : null}
            </div>
            <p className="truncate font-mono text-xs text-muted-foreground" dir="ltr">
              {row.sku}
            </p>
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      id: "category",
      header: "دسته‌بندی / برند",
      hideOnMobile: true,
      cell: (row) => (
        <div className="text-xs">
          <p className="font-medium">{row.primaryCategoryName || "—"}</p>
          <p className="text-muted-foreground">{row.brandName || "—"}</p>
        </div>
      ),
    },
    {
      id: "price",
      header: "قیمت",
      cell: (row) => (
        <div className="text-xs tabular-nums">
          <p className="font-semibold">
            {formatCurrency(row.price?.effectivePrice ?? 0, locale)}
          </p>
          {row.price?.hasActiveDiscount ? (
            <p className="text-muted-foreground line-through">
              {formatCurrency(row.price.originalPrice, locale)}
            </p>
          ) : null}
        </div>
      ),
      sortValue: (row) => row.price?.effectivePrice ?? 0,
    },
    {
      id: "stock",
      header: "موجودی",
      cell: (row) => (
        <Badge variant={row.availableStock > 0 ? "success" : "destructive"}>
          {formatNumber(row.availableStock)} عدد
        </Badge>
      ),
      sortValue: (row) => row.availableStock,
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => {
        const meta = PRODUCT_STATUS_META[row.status];
        return (
          <div className="flex flex-wrap gap-1">
            <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.status}</Badge>
            <StatusBadge
              active={row.isPublished}
              activeLabel="منتشر"
              inactiveLabel="مخفی"
            />
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت محصولات"
        description="فهرست محصولات، مدیریت قیمت‌ها، تنوع‌های کالا، گالری تصاویر و مشخصات فنی"
        crumbs={[{ label: "مدیریت محصولات" }]}
        actions={
          <Can controller="AdminProducts" action="Create">
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              افزودن محصول
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست محصولات فروشگاه"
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
        toolbar={
          <>
            {canCategories ? (
              <SearchableSelect<string>
                value={categoryFilter || null}
                onChange={(v) => {
                  setCategoryFilter(v);
                  setPage(1);
                }}
                onClear={() => {
                  setCategoryFilter("");
                  setPage(1);
                }}
                options={(categoriesData.data ?? []).map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
                placeholder="همه دسته‌بندی‌ها"
                className="w-44"
              />
            ) : null}
            {canBrands ? (
              <SearchableSelect<string>
                value={brandFilter || null}
                onChange={(v) => {
                  setBrandFilter(v);
                  setPage(1);
                }}
                onClear={() => {
                  setBrandFilter("");
                  setPage(1);
                }}
                options={(brandsData.data?.items ?? []).map((b) => ({
                  value: b.id,
                  label: b.name,
                }))}
                placeholder="همه برندها"
                className="w-40"
              />
            ) : null}
            <SearchableSelect<string>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه وضعیت‌ها" },
                ...Object.entries(PRODUCT_STATUS_META).map(([k, meta]) => ({
                  value: k,
                  label: meta.label,
                })),
              ]}
              className="w-40"
            />
          </>
        }
        actions={(row) => (
          <div className="inline-flex items-center gap-1">
            {canViewDetail ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setDetailsProductId(row.id)}
                title="جزئیات، تنوع‌ها و مشخصات فنی"
              >
                <Eye className="size-4 text-primary" aria-hidden />
              </Button>
            ) : null}
            <Can controller="AdminProducts" action="Update">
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
            <Can controller="AdminProducts" action="Delete">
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
          icon: <Package className="size-5" aria-hidden />,
          title: "محصولی یافت نشد",
          description: "فیلترها را تغییر دهید یا یک محصول جدید ثبت کنید.",
        }}
      />

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editingDetail}
        categories={categoriesData.data ?? []}
        brands={brandsData.data?.items ?? []}
        onSaved={reload}
      />

      <ProductDetailsDialog
        open={detailsProductId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsProductId(null);
        }}
        productId={detailsProductId}
        onChanged={reload}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف محصول"
        description={`آیا از حذف محصول «${deleteTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف محصول"
        onConfirm={handleDelete}
      />
    </div>
  );
}
