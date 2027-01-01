import { Loader2, Pencil, Plus, TicketPercent, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import {
  DISCOUNT_TARGET_LABELS,
  DISCOUNT_TYPE_LABELS,
} from "@/lib/constants/ecommerce-labels";
import { formatCurrency } from "@/lib/formatting/dates";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listCategories, listProducts } from "@/services/catalog.service";
import {
  createCoupon,
  deleteCoupon,
  getCouponById,
  listCoupons,
  updateCoupon,
} from "@/services/commerce.service";
import {
  DiscountTargetType,
  DiscountType,
  type CouponDto,
  type CreateCouponDto,
} from "@/types/ecommerce";

const INITIAL_FORM: CreateCouponDto = {
  code: "",
  title: "",
  description: "",
  discountType: DiscountType.Percentage,
  discountValue: 10,
  targetType: DiscountTargetType.OrderTotal,
  startsAtUtc: null,
  endsAtUtc: null,
  usageLimit: null,
  perCustomerLimit: 1,
  minimumOrderAmount: null,
  maximumDiscountAmount: null,
  isFirstOrderOnly: false,
  isActive: true,
  productIds: [],
  categoryIds: [],
};

export function CouponsPage() {
  const { locale, formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const { allowed: canCategories } = usePermission("AdminCategories", "Get");
  const { allowed: canProducts } = usePermission("AdminProducts", "Get");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `coupons:${page}:${debouncedSearch}:${activeFilter}`,
    (signal) =>
      listCoupons(
        {
          page,
          pageSize: 20,
          search: debouncedSearch || undefined,
          activeOnly: activeFilter === "all" ? undefined : activeFilter === "active",
        },
        signal,
      ),
  );

  const categoriesData = useRemoteData(
    canCategories ? "coupons-categories" : null,
    listCategories,
  );
  const productsData = useRemoteData(
    canProducts ? "coupons-products" : null,
    (signal) => listProducts({ pageNumber: 1, pageSize: 100 }, signal),
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CouponDto | null>(null);
  const [form, setForm] = useState<CreateCouponDto>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponDto | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  async function openEdit(row: CouponDto) {
    setFormError(null);
    try {
      const detail = await getCouponById(row.id);
      setEditing(detail);
      setForm({
        code: detail.code,
        title: detail.title,
        description: detail.description ?? "",
        discountType: detail.discountType,
        discountValue: detail.discountValue,
        targetType: detail.targetType,
        startsAtUtc: detail.startsAtUtc ?? null,
        endsAtUtc: detail.endsAtUtc ?? null,
        usageLimit: detail.usageLimit ?? null,
        perCustomerLimit: detail.perCustomerLimit ?? null,
        minimumOrderAmount: detail.minimumOrderAmount ?? null,
        maximumDiscountAmount: detail.maximumDiscountAmount ?? null,
        isFirstOrderOnly: detail.isFirstOrderOnly,
        isActive: detail.isActive,
        productIds: detail.productIds ?? [],
        categoryIds: detail.categoryIds ?? [],
      });
      setFormOpen(true);
    } catch (error) {
      notifyError(error);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.code.trim() || !form.title.trim()) {
      setFormError("کد تخفیف و عنوان الزامی است.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: CreateCouponDto = {
        ...form,
        code: form.code.trim().toUpperCase(),
        title: form.title.trim(),
        description: form.description?.trim() || null,
        productIds:
          form.targetType === DiscountTargetType.SpecificProducts ? form.productIds : [],
        categoryIds:
          form.targetType === DiscountTargetType.SpecificCategories ? form.categoryIds : [],
      };
      if (editing) {
        await updateCoupon(editing.id, payload);
        toast.success("کد تخفیف ویرایش شد.");
      } else {
        await createCoupon(payload);
        toast.success("کد تخفیف جدید ایجاد شد.");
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
    await deleteCoupon(deleteTarget.id);
    toast.success("کد تخفیف حذف شد.");
    setDeleteTarget(null);
    reload();
  }

  const columns: DataTableColumn<CouponDto>[] = [
    {
      id: "code",
      header: "کد / عنوان",
      cell: (row) => (
        <div>
          <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary" dir="ltr">
            {row.code}
          </span>
          <p className="mt-1 text-sm font-medium">{row.title}</p>
        </div>
      ),
    },
    {
      id: "discount",
      header: "مقدار تخفیف",
      cell: (row) => (
        <div className="text-xs">
          <span className="font-semibold">
            {row.discountType === DiscountType.Percentage
              ? `${formatNumber(row.discountValue)}٪`
              : formatCurrency(row.discountValue, locale)}
          </span>
          <p className="text-muted-foreground">
            {DISCOUNT_TARGET_LABELS[row.targetType]}
          </p>
        </div>
      ),
    },
    {
      id: "usage",
      header: "مصرف",
      cell: (row) => (
        <span className="tabular-nums text-xs">
          {formatNumber(row.usageCount)} /{" "}
          {row.usageLimit != null ? formatNumber(row.usageLimit) : "نامحدود"}
        </span>
      ),
    },
    {
      id: "period",
      header: "بازه اعتبار",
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
      cell: (row) => (
        <div className="flex flex-wrap gap-1">
          <StatusBadge active={row.isActive} />
          {row.isFirstOrderOnly ? <Badge variant="info">سفارش اول</Badge> : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت کدهای تخفیف (کوپن‌ها)"
        description="ایجاد و مدیریت کوپن‌های تخفیف درصدی و مبلغ ثابت با محدودیت مصرف و بازه زمانی"
        crumbs={[{ label: "کدهای تخفیف" }]}
        actions={
          <Can controller="AdminCoupons" action="Create">
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              ایجاد کد تخفیف
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست کدهای تخفیف"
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
        toolbar={
          <SearchableSelect<string>
            value={activeFilter}
            onChange={(v) => {
              setActiveFilter(v);
              setPage(1);
            }}
            options={[
              { value: "all", label: "همه کوپن‌ها" },
              { value: "active", label: "فقط فعال‌ها" },
              { value: "inactive", label: "غیرفعال‌ها" },
            ]}
            className="w-40"
          />
        }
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
            <Can controller="AdminCoupons" action="Update">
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
            <Can controller="AdminCoupons" action="Delete">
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
          icon: <TicketPercent className="size-5" aria-hidden />,
          title: "کد تخفیفی یافت نشد",
          description: "برای جذب مشتریان، کد تخفیف جدید تعریف کنید.",
        }}
      />

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
        title={editing ? `ویرایش کوپن «${editing.code}»` : "ایجاد کد تخفیف جدید"}
        size="xl"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cp-code">کد کوپن *</Label>
              <Input
                id="cp-code"
                dir="ltr"
                value={form.code}
                onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))}
                maxLength={50}
                placeholder="ALOBISIM1404"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-title">عنوان *</Label>
              <Input
                id="cp-title"
                value={form.title}
                onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
                maxLength={200}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>نوع تخفیف</Label>
              <SearchableSelect<number>
                value={form.discountType}
                onChange={(v) => setForm((s) => ({ ...s, discountType: v as DiscountType }))}
                options={Object.entries(DISCOUNT_TYPE_LABELS).map(([k, label]) => ({
                  value: Number(k),
                  label,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-val">مقدار تخفیف *</Label>
              <Input
                id="cp-val"
                type="number"
                min={0.01}
                step="any"
                value={form.discountValue}
                onChange={(e) =>
                  setForm((s) => ({ ...s, discountValue: Number(e.target.value) || 0 }))
                }
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>مشمول تخفیف</Label>
              <SearchableSelect<number>
                value={form.targetType}
                onChange={(v) => setForm((s) => ({ ...s, targetType: v as DiscountTargetType }))}
                options={Object.entries(DISCOUNT_TARGET_LABELS).map(([k, label]) => ({
                  value: Number(k),
                  label,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-min-order">حداقل مبلغ سفارش</Label>
              <Input
                id="cp-min-order"
                type="number"
                value={form.minimumOrderAmount ?? ""}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    minimumOrderAmount: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cp-max-disc">سقف مبلغ تخفیف</Label>
              <Input
                id="cp-max-disc"
                type="number"
                value={form.maximumDiscountAmount ?? ""}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    maximumDiscountAmount: e.target.value ? Number(e.target.value) : null,
                  }))
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="cp-usage-limit">سقف مصرف کل</Label>
                <Input
                  id="cp-usage-limit"
                  type="number"
                  min={1}
                  value={form.usageLimit ?? ""}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      usageLimit: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-per-cust">سقف هر مشتری</Label>
                <Input
                  id="cp-per-cust"
                  type="number"
                  min={1}
                  value={form.perCustomerLimit ?? ""}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      perCustomerLimit: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>شروع اعتبار</Label>
              <DateTimePicker
                value={form.startsAtUtc ?? null}
                onChange={(v) => setForm((s) => ({ ...s, startsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>پایان اعتبار</Label>
              <DateTimePicker
                value={form.endsAtUtc ?? null}
                onChange={(v) => setForm((s) => ({ ...s, endsAtUtc: v }))}
              />
            </div>
          </div>

          {form.targetType === DiscountTargetType.SpecificCategories ? (
            <div className="space-y-1.5">
              <Label>دسته‌بندی‌های مشمول</Label>
              <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border p-2.5">
                {(categoriesData.data ?? []).map((cat) => (
                  <label
                    key={cat.id}
                    className="inline-flex items-center gap-1.5 rounded-md border bg-muted/20 px-2.5 py-1 text-xs"
                  >
                    <Checkbox
                      checked={(form.categoryIds ?? []).includes(cat.id)}
                      onCheckedChange={(v) =>
                        setForm((s) => ({
                          ...s,
                          categoryIds: v
                            ? [...(s.categoryIds ?? []), cat.id]
                            : (s.categoryIds ?? []).filter((id) => id !== cat.id),
                        }))
                      }
                    />
                    {cat.name}
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {form.targetType === DiscountTargetType.SpecificProducts ? (
            <div className="space-y-1.5">
              <Label>محصولات مشمول</Label>
              <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto rounded-lg border p-2.5">
                {(productsData.data?.items ?? []).map((prod) => (
                  <label
                    key={prod.id}
                    className="inline-flex items-center gap-1.5 rounded-md border bg-muted/20 px-2.5 py-1 text-xs"
                  >
                    <Checkbox
                      checked={(form.productIds ?? []).includes(prod.id)}
                      onCheckedChange={(v) =>
                        setForm((s) => ({
                          ...s,
                          productIds: v
                            ? [...(s.productIds ?? []), prod.id]
                            : (s.productIds ?? []).filter((id) => id !== prod.id),
                        }))
                      }
                    />
                    {prod.name}
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="cp-desc">توضیحات</Label>
            <Input
              id="cp-desc"
              value={form.description ?? ""}
              onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
              maxLength={1000}
            />
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isFirstOrderOnly}
                onCheckedChange={(v) =>
                  setForm((s) => ({ ...s, isFirstOrderOnly: Boolean(v) }))
                }
              />
              فقط ویژه اولین سفارش مشتری
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال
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
              {editing ? "ذخیره تغییرات" : "ایجاد کد تخفیف"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف کد تخفیف"
        description={`آیا از حذف کد تخفیف «${deleteTarget?.code ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={handleDelete}
      />
    </div>
  );
}
