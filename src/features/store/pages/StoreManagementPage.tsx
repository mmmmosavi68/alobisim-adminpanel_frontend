import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Plus, RefreshCw, Search, Trash2, Pencil, Save, X, Package, Tags, Boxes, ShoppingBag, Warehouse, Settings } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { apiRequest } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/i18n-context";

type Kind = "products" | "categories" | "brands" | "orders" | "inventory" | "store-settings" | "specifications" | "payments" | "shipping" | "coupons" | "promotions" | "customers" | "reviews" | "banners" | "articles" | "reports" | "support";
type Row = Record<string, any>;

const copy = {
  fa: {
    products: "مدیریت محصولات", categories: "مدیریت دسته‌بندی‌ها", brands: "مدیریت برندها", orders: "مدیریت سفارش‌ها", inventory: "مدیریت انبار", "store-settings": "تنظیمات فروشگاه", specifications: "ویژگی‌های محصولات", payments: "پرداخت‌ها", shipping: "روش‌های ارسال", coupons: "کدهای تخفیف", promotions: "تخفیف‌ها و جشنواره‌ها", customers: "مشتریان", reviews: "نظرات مشتریان", banners: "بنرها و اسلایدرها", articles: "مقالات و مطالب", reports: "گزارش‌های فروش", support: "تیکت‌های پشتیبانی",
    description: "اطلاعات این بخش مستقیماً از پایگاه داده و API فروشگاه دریافت می‌شود.", add: "افزودن", edit: "ویرایش", delete: "حذف", save: "ذخیره", cancel: "انصراف", refresh: "بروزرسانی", search: "جستجو", name: "نام فارسی / عنوان", category: "دسته‌بندی", brand: "برند", slug: "نامک", sku: "کد کالا", price: "قیمت فروش (ریال)", original: "قیمت اصلی (ریال)", stock: "موجودی اولیه", image: "آدرس تصویر", descriptionField: "توضیحات", featured: "محصول ویژه", active: "فعال", published: "منتشرشده", actions: "عملیات", loading: "در حال دریافت اطلاعات…", empty: "رکوردی یافت نشد.", failed: "دریافت اطلاعات ناموفق بود.", saved: "تغییرات ذخیره شد.", deleted: "رکورد حذف شد.", confirmDelete: "این رکورد حذف شود؟", customer: "مشتری", total: "مبلغ نهایی", status: "وضعیت سفارش", updateStatus: "تغییر وضعیت", adjust: "اصلاح موجودی", delta: "مقدار تغییر موجودی (+ / -)", product: "محصول", quantity: "موجودی قابل فروش", reserved: "رزرو شده", currency: "مبلغ (ریال/تومان طبق تنظیم محصول)", settings: "کلیدهای تنظیمات عمومی",
  },
  en: {
    products: "Products", categories: "Categories", brands: "Brands", orders: "Orders", inventory: "Inventory", "store-settings": "Store settings", specifications: "Product attributes", payments: "Payments", shipping: "Shipping methods", coupons: "Coupons", promotions: "Discounts & promotions", customers: "Customers", reviews: "Product reviews", banners: "Banners & sliders", articles: "Articles", reports: "Sales reports", support: "Support tickets",
    description: "This section reads and updates live store data through the backend API.", add: "Add", edit: "Edit", delete: "Delete", save: "Save", cancel: "Cancel", refresh: "Refresh", search: "Search", name: "Name", category: "Category", brand: "Brand", slug: "Slug", sku: "SKU", price: "Selling price (IRR)", original: "Original price (IRR)", stock: "Initial stock", image: "Image URL", descriptionField: "Description", featured: "Featured", active: "Active", published: "Published", actions: "Actions", loading: "Loading…", empty: "No records found.", failed: "Could not load data.", saved: "Changes saved.", deleted: "Record deleted.", confirmDelete: "Delete this record?", customer: "Customer", total: "Total", status: "Order status", updateStatus: "Update status", adjust: "Adjust stock", delta: "Stock change (+ / -)", product: "Product", quantity: "Available", reserved: "Reserved", currency: "Amount (currency configured per product)", settings: "General settings keys",
  },
  ar: {
    products: "إدارة المنتجات", categories: "إدارة الفئات", brands: "إدارة العلامات التجارية", orders: "إدارة الطلبات", inventory: "إدارة المخزون", "store-settings": "إعدادات المتجر", specifications: "خصائص المنتجات", payments: "المدفوعات", shipping: "طرق الشحن", coupons: "القسائم", promotions: "الخصومات والعروض", customers: "العملاء", reviews: "تقييمات المنتجات", banners: "اللافتات والشرائح", articles: "المقالات", reports: "تقارير المبيعات", support: "تذاكر الدعم",
    description: "تُقرأ بيانات هذا القسم وتُحدّث مباشرة عبر واجهة الخادم.", add: "إضافة", edit: "تعديل", delete: "حذف", save: "حفظ", cancel: "إلغاء", refresh: "تحديث", search: "بحث", name: "الاسم", category: "الفئة", brand: "العلامة التجارية", slug: "الرابط المختصر", sku: "رمز المنتج", price: "سعر البيع (ريال)", original: "السعر الأصلي (ريال)", stock: "المخزون الأولي", image: "رابط الصورة", descriptionField: "الوصف", featured: "منتج مميز", active: "نشط", published: "منشور", actions: "الإجراءات", loading: "جارٍ التحميل…", empty: "لا توجد سجلات.", failed: "تعذر تحميل البيانات.", saved: "تم حفظ التغييرات.", deleted: "تم حذف السجل.", confirmDelete: "هل تريد حذف هذا السجل؟", customer: "العميل", total: "الإجمالي", status: "حالة الطلب", updateStatus: "تحديث الحالة", adjust: "تعديل المخزون", delta: "تغيير المخزون (+ / -)", product: "المنتج", quantity: "المتاح", reserved: "محجوز", currency: "المبلغ حسب عملة المنتج", settings: "إعدادات المتجر العامة",
  },
} as const;
type UiCopy = { [K in keyof typeof copy.fa]: string };

// Keep resource URLs free of query strings: edit/delete URLs append an ID to these paths.
const endpoints: Record<Kind, string> = {
  products: "/api/v1/admin/products", categories: "/api/v1/admin/categories", brands: "/api/v1/admin/brands",
  orders: "/api/v1/admin/orders", inventory: "/api/v1/admin/inventory", "store-settings": "/api/v1/admin/store-settings",
  specifications: "/api/v1/admin/specifications/attributes", payments: "/api/v1/admin/payments",
  shipping: "/api/v1/admin/shipping/methods", coupons: "/api/v1/admin/coupons",
  promotions: "/api/v1/admin/promotions", customers: "/api/v1/admin/customers",
  reviews: "/api/v1/admin/reviews", banners: "/api/v1/admin/banners",
  articles: "/api/v1/admin/articles", reports: "/api/v1/admin/reports/sales-overview", support: "/api/v1/admin/support/tickets",
};
const listUrls: Partial<Record<Kind, string>> = {
  products: "?PageNumber=1&PageSize=100", orders: "?PageNumber=1&PageSize=100", inventory: "?page=1&pageSize=100",
  payments: "?page=1&pageSize=100", coupons: "?page=1&pageSize=100", promotions: "?page=1&pageSize=100",
  customers: "?page=1&pageSize=100", reviews: "?page=1&pageSize=100", banners: "?page=1&pageSize=100",
  articles: "?page=1&pageSize=100", support: "?page=1&pageSize=100",
};
const orderStatuses = ["", "Pending", "AwaitingPayment", "Paid", "Processing", "PreparingShipment", "Shipped", "Delivered", "Cancelled", "Refunded", "PartiallyRefunded"];

export function StoreManagementPage({ kind }: { kind: Kind }) {
  const { locale } = useI18n();
  const c = copy[locale] as UiCopy;
  const [rows, setRows] = useState<Row[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<Row[]>([]);
  const [brandOptions, setBrandOptions] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const emptyForm = { name: "", slug: "", sku: "", price: "", originalPrice: "", stock: "0", image: "", description: "", featured: false, categoryId: "", brandId: "" };
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest<any>(`${endpoints[kind]}${listUrls[kind] ?? ""}`);
      let data: Row[] = kind === "reports" ? [result] : (Array.isArray(result) ? result : (result?.items ?? []));
      if (kind === "banners") {
        const sliders = await apiRequest<any>("/api/v1/admin/banners/sliders?page=1&pageSize=100");
        data = [...data.map((x) => ({ ...x, __recordType: "Banner" })), ...(sliders?.items ?? []).map((x: Row) => ({ ...x, __recordType: "Slider" }))];
      }
      if (kind === "promotions") {
        const discounts = await apiRequest<any>("/api/v1/admin/promotions/discounts?page=1&pageSize=100");
        data = [...data.map((x) => ({ ...x, __recordType: "Promotion" })), ...(discounts?.items ?? []).map((x: Row) => ({ ...x, __recordType: "Discount" }))];
      }
      setRows(data);
      if (kind === "products") {
        const [categoryRows, brandResult] = await Promise.all([
          apiRequest<Row[]>("/api/v1/admin/categories"),
          apiRequest<any>("/api/v1/admin/brands?page=1&pageSize=100"),
        ]);
        setCategoryOptions(categoryRows ?? []);
        setBrandOptions(brandResult?.items ?? []);
      }
    } catch (error) {
      console.error(error);
      toast.error(c.failed);
      setRows([]);
    } finally { setLoading(false); }
  }, [kind, c.failed]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    if (!q) return rows;
    return rows.filter((row) => JSON.stringify(row).toLocaleLowerCase().includes(q));
  }, [rows, search]);

  const resetForm = () => { setEditing(null); setFormOpen(false); setForm(emptyForm); };
  const beginEdit = async (row?: Row) => {
    if (!row) { setEditing(null); setForm(emptyForm); setFormOpen(true); return; }
    if (kind === "products") {
      try {
        // Load the complete product before editing; the list DTO intentionally omits long text, images and SEO fields.
        const detail = await apiRequest<Row>(`${endpoints.products}/${row.id}`);
        setEditing(detail);
        setForm({ name: detail.name ?? "", slug: detail.slug ?? "", sku: detail.sku ?? "", price: String(detail.price?.sellingPrice ?? detail.price?.effectivePrice ?? ""), originalPrice: String(detail.price?.originalPrice ?? ""), stock: String(detail.availableStock ?? 0), image: detail.mainImageUrl ?? "", description: detail.shortDescription ?? "", featured: Boolean(detail.isFeatured), categoryId: detail.primaryCategoryId ?? "", brandId: detail.brandId ?? "" });
        setFormOpen(true);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : c.failed);
      }
      return;
    }
    setEditing(row);
    setForm({ name: row.name ?? "", slug: row.slug ?? "", sku: row.sku ?? "", price: String(row.price?.effectivePrice ?? row.price?.sellingPrice ?? ""), originalPrice: String(row.price?.originalPrice ?? ""), stock: String(row.availableStock ?? 0), image: row.mainImageUrl ?? row.imageUrl ?? "", description: row.shortDescription ?? row.description ?? "", featured: Boolean(row.isFeatured), categoryId: row.primaryCategoryId ?? "", brandId: row.brandId ?? "" });
    setFormOpen(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      if (kind === "products") {
        const price = { originalPrice: Number(form.originalPrice || form.price), sellingPrice: Number(form.price), discountedPrice: editing?.price?.discountedPrice ?? null, discountStartAtUtc: editing?.price?.discountStartAtUtc ?? null, discountEndAtUtc: editing?.price?.discountEndAtUtc ?? null };
        const body = editing ? {
          name: form.name, slug: form.slug || undefined, sku: form.sku,
          shortDescription: form.description, mainImageUrl: form.image,
          brandId: form.brandId || undefined,
          primaryCategoryId: form.categoryId || undefined,
          categoryIds: form.categoryId ? [form.categoryId] : [],
          status: editing.status ?? 1,
          isPublished: editing.isPublished ?? true,
          isFeatured: form.featured,
          isNew: editing.isNew ?? false,
          isPhysical: editing.isPhysical ?? true,
          weightGrams: editing.weightGrams ?? null,
          lengthCm: editing.lengthCm ?? null,
          widthCm: editing.widthCm ?? null,
          heightCm: editing.heightCm ?? null,
          seoTitle: editing.seoTitle ?? null,
          seoDescription: editing.seoDescription ?? null,
          seoKeywords: editing.seoKeywords ?? null,
          price,
        } : {
          name: form.name, slug: form.slug || undefined, sku: form.sku,
          shortDescription: form.description, mainImageUrl: form.image,
          brandId: form.brandId || null, primaryCategoryId: form.categoryId || null,
          categoryIds: form.categoryId ? [form.categoryId] : [],
          status: 1, isPublished: true, isFeatured: form.featured, isNew: false,
          isPhysical: true, price, initialStock: Number(form.stock || 0), minimumStockThreshold: 2,
        };
        if (editing) await apiRequest(`${endpoints.products}/${editing.id}`, { method: "PUT", body });
        else await apiRequest(endpoints.products, { method: "POST", body });
      } else if (kind === "categories" || kind === "brands") {
        const body = kind === "categories"
          ? { name: form.name, slug: form.slug || undefined, description: form.description, imageUrl: form.image, displayOrder: 0, isActive: true }
          : { name: form.name, slug: form.slug || undefined, description: form.description, logoUrl: form.image, displayOrder: 0, isActive: true };
        if (editing) await apiRequest(`${endpoints[kind]}/${editing.id}`, { method: "PUT", body });
        else await apiRequest(endpoints[kind], { method: "POST", body });
      }
      toast.success(c.saved); resetForm(); await load();
    } catch (error) { console.error(error); toast.error(error instanceof Error ? error.message : c.failed); }
    finally { setSaving(false); }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(c.confirmDelete)) return;
    try { await apiRequest(`${endpoints[kind]}/${row.id}`, { method: "DELETE" }); toast.success(c.deleted); await load(); }
    catch (error) { toast.error(error instanceof Error ? error.message : c.failed); }
  };

  const changeOrderStatus = async (row: Row, status: number) => {
    try { await apiRequest(`${endpoints.orders}/${row.id}/status`, { method: "PUT", body: { status } }); toast.success(c.saved); await load(); }
    catch (error) { toast.error(error instanceof Error ? error.message : c.failed); }
  };

  const adjustStock = async (row: Row) => {
    const raw = window.prompt(c.delta, "1");
    if (raw === null) return;
    const delta = Number(raw);
    if (!Number.isInteger(delta) || delta === 0) { toast.error(c.failed); return; }
    try {
      await apiRequest(`${endpoints.inventory}/adjust`, { method: "POST", body: { productId: row.productId, productVariantId: row.productVariantId ?? null, transactionType: delta > 0 ? 3 : 4, quantityDelta: delta, note: "Admin panel adjustment" } });
      toast.success(c.saved); await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : c.failed); }
  };

  const title = c[kind];
  const Icon = kind === "products" ? Package : kind === "categories" ? Tags : kind === "brands" ? Boxes : kind === "orders" ? ShoppingBag : kind === "inventory" ? Warehouse : kind === "reports" ? Settings : kind === "support" ? ShoppingBag : Settings;
  const canEdit = kind === "products" || kind === "categories" || kind === "brands";

  return <>
    <PageHeader title={title} description={c.description} crumbs={[{ label: title }]} />
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span><div><h2 className="font-semibold">{title}</h2><p className="text-xs text-muted-foreground">{rows.length} records</p></div></div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative"><Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={c.search} className="h-10 w-44 rounded-xl border border-input bg-background ps-9 pe-3 text-sm outline-none focus:ring-2 focus:ring-ring" /></label>
          <button type="button" onClick={() => void load()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm hover:bg-accent"><RefreshCw className="size-4"/>{c.refresh}</button>
          {canEdit && <button type="button" onClick={() => beginEdit()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground"><Plus className="size-4"/>{c.add}</button>}
        </div>
      </div>

      {canEdit && formOpen && <form onSubmit={save} className="grid gap-3 rounded-xl border border-border bg-muted/30 p-4 md:grid-cols-2">
        <Field label={c.name} value={form.name} onChange={(name) => setForm((v) => ({ ...v, name }))} required />
        <Field label={c.slug} value={form.slug} onChange={(slug) => setForm((v) => ({ ...v, slug }))} />
        {kind === "products" && <><Field label={c.sku} value={form.sku} onChange={(sku) => setForm((v) => ({ ...v, sku }))} required/><Field label={c.price} type="number" value={form.price} onChange={(price) => setForm((v) => ({ ...v, price }))} required/><Field label={c.original} type="number" value={form.originalPrice} onChange={(originalPrice) => setForm((v) => ({ ...v, originalPrice }))}/>{!editing && <Field label={c.stock} type="number" value={form.stock} onChange={(stock) => setForm((v) => ({ ...v, stock }))}/>}
          <label className="grid gap-1.5 text-sm"><span className="font-medium">{c.category}</span><select value={form.categoryId} onChange={(e) => setForm((v) => ({ ...v, categoryId: e.target.value }))} className="h-10 rounded-xl border border-input bg-background px-3"><option value="">—</option>{categoryOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="grid gap-1.5 text-sm"><span className="font-medium">{c.brand}</span><select value={form.brandId} onChange={(e) => setForm((v) => ({ ...v, brandId: e.target.value }))} className="h-10 rounded-xl border border-input bg-background px-3"><option value="">—</option>{brandOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <Field label={c.image} value={form.image} onChange={(image) => setForm((v) => ({ ...v, image }))}/><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.featured} onChange={(e) => setForm((v) => ({ ...v, featured: e.target.checked }))}/>{c.featured}</label></>}
        {kind !== "products" && <><Field label={c.image} value={form.image} onChange={(image) => setForm((v) => ({ ...v, image }))}/><Field label={c.descriptionField} value={form.description} onChange={(description) => setForm((v) => ({ ...v, description }))}/></>}
        <div className="flex items-center gap-2 md:col-span-2"><button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"><Save className="size-4"/>{saving ? "…" : c.save}</button><button type="button" onClick={resetForm} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm"><X className="size-4"/>{c.cancel}</button></div>
      </form>}

      {loading ? <div className="py-16 text-center text-sm text-muted-foreground">{c.loading}</div> : filtered.length === 0 ? <div className="py-16 text-center text-sm text-muted-foreground">{c.empty}</div> : <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[680px] text-sm"><thead className="bg-muted/60 text-start"><tr>{tableHeaders(kind, c).map((header) => <th key={header} className="px-4 py-3 text-start font-semibold">{header}</th>)}<th className="px-4 py-3 text-end">{c.actions}</th></tr></thead><tbody className="divide-y divide-border">{filtered.map((row) => <tr key={row.id} className="hover:bg-muted/30">{tableCells(kind, row, c).map((cell, index) => <td key={index} className="max-w-64 truncate px-4 py-3">{cell}</td>)}<td className="px-4 py-3"><div className="flex justify-end gap-2">{canEdit && <button onClick={() => beginEdit(row)} className="rounded-lg p-2 text-primary hover:bg-primary/10" title={c.edit}><Pencil className="size-4"/></button>}{kind === "inventory" && <button onClick={() => void adjustStock(row)} className="rounded-lg p-2 text-primary hover:bg-primary/10" title={c.adjust}><Package className="size-4"/></button>}{canEdit && <button onClick={() => void remove(row)} className="rounded-lg p-2 text-destructive hover:bg-destructive/10" title={c.delete}><Trash2 className="size-4"/></button>}{kind === "orders" && <select value={row.status} onChange={(e) => void changeOrderStatus(row, Number(e.target.value))} className="h-9 rounded-lg border border-input bg-background px-2 text-xs" aria-label={c.updateStatus}>{orderStatuses.slice(1).map((name, index) => <option key={name} value={index + 1}>{name}</option>)}</select>}</div></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}

function Field({ label, value, onChange, required = false, type = "text" }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string }) {
  return <label className="grid gap-1.5 text-sm"><span className="font-medium">{label}</span><input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-xl border border-input bg-background px-3 outline-none focus:ring-2 focus:ring-ring" /></label>;
}
function tableHeaders(kind: Kind, c: UiCopy) {
  if (kind === "products") return [c.name, c.sku, c.price, c.stock, c.published];
  if (kind === "categories" || kind === "brands") return [c.name, c.slug, c.active];
  if (kind === "orders") return ["Order #", c.customer, c.total, c.status];
  if (kind === "inventory") return [c.product, c.sku, c.quantity, c.reserved];
  if (kind === "specifications") return [c.name, "Code", "Type", c.active];
  if (kind === "payments") return ["Payment #", "Order", c.total, "Gateway", c.status];
  if (kind === "shipping") return [c.name, "Provider", "Cost", c.active];
  if (kind === "coupons") return ["Code", c.name, "Discount", c.active];
  if (kind === "promotions") return ["Type", c.name, "Discount", "Start", "End"];
  if (kind === "customers") return [c.customer, "Mobile", "Email", "Orders"];
  if (kind === "reviews") return [c.product, c.customer, "Rating", "Review", c.status];
  if (kind === "banners") return ["Type", c.name, "Placement", c.active];
  if (kind === "articles") return [c.name, c.slug, c.status, "Published"];
  if (kind === "reports") return ["Orders", "Revenue", "Average order", "Customers"];
  if (kind === "support") return ["Ticket", c.customer, "Subject", "Priority", c.status];
  return ["Key", "Group", "Value"];
}
function tableCells(kind: Kind, row: Row, c: UiCopy): ReactNode[] {
  if (kind === "products") return [row.name, row.sku, Number(row.price?.effectivePrice ?? row.price?.sellingPrice ?? 0).toLocaleString(), row.availableStock ?? 0, row.isPublished ? c.published : "Draft"];
  if (kind === "categories" || kind === "brands") return [row.name, row.slug, row.isActive ? c.active : "Inactive"];
  if (kind === "orders") return [row.orderNumber, row.recipientName, `${Number(row.payableAmount ?? row.totalAmount ?? 0).toLocaleString()} ${row.currency ?? ""}`, orderStatuses[row.status] ?? row.status];
  if (kind === "inventory") return [row.productName, row.sku, row.availableQuantity, row.reservedQuantity];
  if (kind === "specifications") return [row.name, row.code, row.dataType, row.isActive ? c.active : "Inactive"];
  if (kind === "payments") return [row.paymentNumber ?? row.id, row.orderNumber ?? row.orderId, Number(row.amount ?? row.paidAmount ?? 0).toLocaleString(), row.gatewayName, row.status];
  if (kind === "shipping") return [row.name, row.provider, Number(row.baseCost ?? row.cost ?? 0).toLocaleString(), row.isActive ? c.active : "Inactive"];
  if (kind === "coupons") return [row.code, row.name ?? row.description, `${row.discountValue ?? row.value ?? 0} ${row.discountType ?? ""}`, row.isActive ? c.active : "Inactive"];
  if (kind === "promotions") return [row.__recordType, row.name ?? row.title, `${row.discountValue ?? row.value ?? ""} ${row.discountType ?? ""}`, row.startAtUtc ?? row.startDate, row.endAtUtc ?? row.endDate];
  if (kind === "customers") return [row.fullName ?? row.name, row.mobile ?? row.phoneNumber, row.email, row.ordersCount ?? row.totalOrders ?? 0];
  if (kind === "reviews") return [row.productName, row.customerName ?? row.userName, row.rating, row.title ?? row.comment, row.status];
  if (kind === "banners") return [row.__recordType, row.title, row.placement ?? row.position, row.isActive ? c.active : "Inactive"];
  if (kind === "articles") return [row.title, row.slug, row.status, row.publishedAtUtc ?? row.publishedAt];
  if (kind === "reports") return [row.totalOrders ?? 0, Number(row.totalRevenue ?? row.revenue ?? 0).toLocaleString(), Number(row.averageOrderValue ?? 0).toLocaleString(), row.totalCustomers ?? 0];
  if (kind === "support") return [row.ticketNumber ?? row.id, row.customerName ?? row.userName, row.subject, row.priority, row.status];
  return [row.key, row.group, row.value];
}
