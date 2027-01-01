import { BadgeCheck, Layers, Star } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { resolveMediaUrl } from "@/components/shared/image-upload-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { listBrands, listCategories } from "@/services/catalog.service";
import {
  getStorefrontHome,
  setBrandFeatured,
  setCategoryFeatured,
} from "@/services/content.service";

export function FeaturedPage() {
  const { notifyError } = useApiError();
  const { allowed: canSetCategory } = usePermission("AdminFeatured", "SetCategory");
  const { allowed: canSetBrand } = usePermission("AdminFeatured", "SetBrand");
  const { allowed: canListCategories } = usePermission("AdminCategories", "Get");
  const { allowed: canListBrands } = usePermission("AdminBrands", "Get");

  const homeData = useRemoteData("featured-home", getStorefrontHome);
  const categoriesData = useRemoteData(
    canListCategories ? "featured-categories" : null,
    listCategories,
  );
  const brandsData = useRemoteData(
    canListBrands ? "featured-brands" : null,
    (signal) => listBrands({ page: 1, pageSize: 100 }, signal),
  );

  const featuredCatIds = new Set(homeData.data?.featuredCategoryIds ?? []);
  const featuredBrandIds = new Set(homeData.data?.featuredBrandIds ?? []);

  async function toggleCategory(id: string) {
    try {
      const next = !featuredCatIds.has(id);
      await setCategoryFeatured(id, next);
      toast.success(
        next ? "دسته‌بندی به منتخب‌ها اضافه شد." : "دسته‌بندی از منتخب‌ها حذف شد.",
      );
      homeData.reload();
    } catch (err) {
      notifyError(err);
    }
  }

  async function toggleBrand(id: string) {
    try {
      const next = !featuredBrandIds.has(id);
      await setBrandFeatured(id, next);
      toast.success(next ? "برند به منتخب‌ها اضافه شد." : "برند از منتخب‌ها حذف شد.");
      homeData.reload();
    } catch (err) {
      notifyError(err);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="منتخب‌های صفحه اصلی فروشگاه"
        description="انتخاب دسته‌بندی‌ها و برندهای برگزیده برای نمایش در صفحه اصلی ویترین فروشگاه"
        crumbs={[{ label: "منتخب‌های صفحه اصلی" }]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Featured Categories */}
        <section className="surface space-y-4 p-5">
          <div className="flex items-center gap-2">
            <Layers className="size-5 text-primary" aria-hidden />
            <h2 className="font-semibold">دسته‌بندی‌های منتخب</h2>
          </div>

          {categoriesData.loading || homeData.loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (categoriesData.data ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              دسته‌بندی‌ای در دسترس نیست.
            </p>
          ) : (
            <ul className="divide-y">
              {(categoriesData.data ?? []).map((cat) => {
                const isFeatured = featuredCatIds.has(cat.id);
                return (
                  <li key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {cat.imageUrl ? (
                        <img
                          src={resolveMediaUrl(cat.imageUrl)}
                          alt={cat.name}
                          className="size-8 rounded border object-cover"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{cat.name}</p>
                        <StatusBadge active={cat.isActive} />
                      </div>
                    </div>
                    {canSetCategory ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={isFeatured ? "default" : "outline"}
                        onClick={() => void toggleCategory(cat.id)}
                      >
                        <Star
                          className={isFeatured ? "size-4 fill-current" : "size-4"}
                          aria-hidden
                        />
                        {isFeatured ? "منتخب" : "انتخاب"}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Featured Brands */}
        <section className="surface space-y-4 p-5">
          <div className="flex items-center gap-2">
            <BadgeCheck className="size-5 text-primary" aria-hidden />
            <h2 className="font-semibold">برندهای منتخب</h2>
          </div>

          {brandsData.loading || homeData.loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (brandsData.data?.items ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              برندی در دسترس نیست.
            </p>
          ) : (
            <ul className="divide-y">
              {(brandsData.data?.items ?? []).map((brand) => {
                const isFeatured = featuredBrandIds.has(brand.id);
                return (
                  <li key={brand.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {brand.logoUrl ? (
                        <img
                          src={resolveMediaUrl(brand.logoUrl)}
                          alt={brand.name}
                          className="size-8 rounded border object-contain p-0.5"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{brand.name}</p>
                        <StatusBadge active={brand.isActive} />
                      </div>
                    </div>
                    {canSetBrand ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={isFeatured ? "default" : "outline"}
                        onClick={() => void toggleBrand(brand.id)}
                      >
                        <Star
                          className={isFeatured ? "size-4 fill-current" : "size-4"}
                          aria-hidden
                        />
                        {isFeatured ? "منتخب" : "انتخاب"}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
