import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, RefreshCw, Pencil, Trash2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { apiRequest } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/i18n-context";

type ContentKind = "articles" | "banners" | "store-settings";
type Row = Record<string, any>;
type FormState = Record<string, string | boolean>;

const labels = {
  fa: {
    articles: "مجله فنی و مقالات", banners: "بنرها و اسلایدرها", "store-settings": "محتوای صفحات و تنظیمات سایت",
    description: "اطلاعات این بخش مستقیماً در پایگاه داده ذخیره می‌شود و از API عمومی فروشگاه قابل دریافت است.", add: "افزودن", edit: "ویرایش", delete: "حذف", save: "ذخیره", cancel: "انصراف", refresh: "بروزرسانی", loading: "در حال دریافت اطلاعات…", empty: "موردی ثبت نشده است.", failed: "دریافت اطلاعات ناموفق بود.", confirm: "این مورد حذف شود؟", title: "عنوان", slug: "نامک", summary: "خلاصه", content: "متن کامل", image: "آدرس تصویر", author: "نویسنده", published: "منتشر شود", active: "فعال", type: "نوع محتوا", banner: "بنر", slider: "اسلایدر", placement: "محل نمایش", order: "ترتیب نمایش", subtitle: "زیرعنوان", button: "متن دکمه", target: "لینک مقصد", mobileImage: "تصویر موبایل", key: "کلید تنظیم", value: "مقدار / JSON", group: "گروه", descriptionField: "توضیحات", public: "عمومی", saved: "تغییرات ذخیره شد.", deleted: "حذف شد.", jsonHint: "برای محتوای صفحه اصلی، هدر، فوتر و درباره ما از کلیدهای SiteContent:Home، SiteContent:HeaderFooter، SiteContent:AboutPage و SiteContent:ContactPage استفاده کن. مقدار می‌تواند JSON سه‌زبانه fa/en/ar باشد.", start: "شروع نمایش (UTC)", end: "پایان نمایش (UTC)"
  },
  en: {
    articles: "Technical journal & articles", banners: "Banners & sliders", "store-settings": "Website pages & settings",
    description: "These records are persisted in the database and exposed through the storefront API.", add: "Add", edit: "Edit", delete: "Delete", save: "Save", cancel: "Cancel", refresh: "Refresh", loading: "Loading…", empty: "No records found.", failed: "Could not load data.", confirm: "Delete this item?", title: "Title", slug: "Slug", summary: "Summary", content: "Content", image: "Image URL", author: "Author", published: "Published", active: "Active", type: "Content type", banner: "Banner", slider: "Slider", placement: "Placement", order: "Display order", subtitle: "Subtitle", button: "Button text", target: "Target URL", mobileImage: "Mobile image", key: "Setting key", value: "Value / JSON", group: "Group", descriptionField: "Description", public: "Public", saved: "Changes saved.", deleted: "Deleted.", jsonHint: "Use SiteContent:Home, SiteContent:HeaderFooter, SiteContent:AboutPage and SiteContent:ContactPage for homepage, header/footer and about page content. Values can be fa/en/ar JSON.", start: "Start (UTC)", end: "End (UTC)"
  },
  ar: {
    articles: "المجلة الفنية والمقالات", banners: "اللافتات وشرائح العرض", "store-settings": "محتوى الصفحات وإعدادات الموقع",
    description: "يتم حفظ هذه السجلات مباشرة في قاعدة البيانات وإتاحتها عبر واجهة المتجر.", add: "إضافة", edit: "تعديل", delete: "حذف", save: "حفظ", cancel: "إلغاء", refresh: "تحديث", loading: "جارٍ التحميل…", empty: "لا توجد سجلات.", failed: "تعذر تحميل البيانات.", confirm: "هل تريد حذف هذا العنصر؟", title: "العنوان", slug: "الرابط المختصر", summary: "الملخص", content: "المحتوى", image: "رابط الصورة", author: "الكاتب", published: "منشور", active: "نشط", type: "نوع المحتوى", banner: "لافتة", slider: "شريحة", placement: "موضع العرض", order: "ترتيب العرض", subtitle: "العنوان الفرعي", button: "نص الزر", target: "الرابط الهدف", mobileImage: "صورة الهاتف", key: "مفتاح الإعداد", value: "القيمة / JSON", group: "المجموعة", descriptionField: "الوصف", public: "عام", saved: "تم حفظ التغييرات.", deleted: "تم الحذف.", jsonHint: "استخدم SiteContent:Home وSiteContent:HeaderFooter وSiteContent:AboutPage وSiteContent:ContactPage لمحتوى الرئيسية والترويسة والتذييل وصفحة من نحن. يمكن أن تكون القيمة JSON بثلاث لغات fa/en/ar.", start: "البداية (UTC)", end: "النهاية (UTC)"
  }
} as const;

const empty: FormState = { title: "", slug: "", summary: "", content: "", image: "", author: "", published: true, active: true, type: "banner", placement: "1", order: "0", subtitle: "", button: "", target: "", mobileImage: "", key: "", value: "", group: "General", description: "", public: true, start: "", end: "" };
const base = { articles: "/api/v1/admin/articles", banners: "/api/v1/admin/banners", "store-settings": "/api/v1/admin/store-settings" };

export function ContentManagementPage({ kind }: { kind: ContentKind }) {
  const { locale } = useI18n();
  const c = labels[locale];
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<FormState>(empty);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recordType, setRecordType] = useState<"banner" | "slider">("banner");
  const [contactForm, setContactForm] = useState<FormState>({ title: "", phone: "", supportPhone: "", email: "", address: "", workingHours: "", instagramUrl: "", telegramUrl: "", whatsAppNumber: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (kind === "articles") {
        const result = await apiRequest<any>(`${base.articles}?page=1&pageSize=100`);
        setRows(result?.items ?? []);
      } else if (kind === "banners") {
        const [banners, sliders] = await Promise.all([
          apiRequest<any>(`${base.banners}?page=1&pageSize=100`),
          apiRequest<any>(`${base.banners}/sliders?page=1&pageSize=100`),
        ]);
        setRows([...(banners?.items ?? []).map((x: Row) => ({ ...x, __type: "banner" })), ...(sliders?.items ?? []).map((x: Row) => ({ ...x, __type: "slider" }))]);
      } else {
        const [result, contact] = await Promise.all([
          apiRequest<any>(base["store-settings"]),
          apiRequest<any>("/api/v1/StoreSettings/contact").catch(() => null),
        ]);
        setRows(Array.isArray(result) ? result : result?.items ?? []);
        setContactForm({ title: contact?.title ?? "", phone: contact?.phone ?? "", supportPhone: contact?.supportPhone ?? "", email: contact?.email ?? "", address: contact?.address ?? "", workingHours: contact?.workingHours ?? "", instagramUrl: contact?.instagramUrl ?? "", telegramUrl: contact?.telegramUrl ?? "", whatsAppNumber: contact?.whatsAppNumber ?? "" });
      }
    } catch (error) {
      console.error(error); toast.error(error instanceof Error ? error.message : c.failed); setRows([]);
    } finally { setLoading(false); }
  }, [kind, c.failed]);

  useEffect(() => { void load(); }, [load]);

  const beginEdit = (row?: Row) => {
    if (!row) { setEditing(null); setForm({ ...empty }); setRecordType("banner"); setOpen(true); return; }
    setEditing(row);
    setRecordType(row.__type ?? "banner");
    setForm(kind === "articles" ? {
      ...empty, title: row.title ?? "", slug: row.slug ?? "", summary: row.summary ?? "", content: row.content ?? "", image: row.coverImageUrl ?? "", author: row.authorName ?? "", published: Boolean(row.isPublished)
    } : kind === "banners" ? {
      ...empty, title: row.title ?? "", subtitle: row.subtitle ?? "", image: row.imageUrl ?? "", mobileImage: row.mobileImageUrl ?? "", target: row.targetUrl ?? "", placement: String(row.placement ?? 1), order: String(row.displayOrder ?? 0), button: row.buttonText ?? "", active: Boolean(row.isActive), start: row.startsAtUtc ?? "", end: row.endsAtUtc ?? ""
    } : {
      ...empty, key: row.key ?? "", value: row.value ?? "", group: row.group ?? "General", description: row.description ?? "", public: Boolean(row.isPublic)
    });
    setOpen(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      if (kind === "articles") {
        const body = { title: String(form.title), slug: String(form.slug), summary: String(form.summary), content: String(form.content), coverImageUrl: String(form.image), authorName: String(form.author), isPublished: Boolean(form.published) };
        if (editing) await apiRequest(`${base.articles}/${editing.id}`, { method: "PUT", body });
        else await apiRequest(base.articles, { method: "POST", body });
      } else if (kind === "banners") {
        const body = { title: String(form.title), subtitle: String(form.subtitle), imageUrl: String(form.image), mobileImageUrl: String(form.mobileImage) || null, targetUrl: String(form.target) || null, displayOrder: Number(form.order), startsAtUtc: String(form.start) || null, endsAtUtc: String(form.end) || null, isActive: Boolean(form.active), ...(recordType === "banner" ? { placement: Number(form.placement) } : { buttonText: String(form.button) }) };
        const route = recordType === "slider" ? `${base.banners}/sliders` : base.banners;
        if (editing) await apiRequest(`${route}/${editing.id}`, { method: "PUT", body });
        else await apiRequest(route, { method: "POST", body });
      } else {
        const body = { key: String(form.key), value: String(form.value), group: String(form.group), description: String(form.description) || null, isPublic: Boolean(form.public) };
        await apiRequest(base["store-settings"], { method: "PUT", body });
      }
      toast.success(c.saved); setOpen(false); setEditing(null); setForm({ ...empty }); await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : c.failed); }
    finally { setSaving(false); }
  };

  const saveContact = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(contactForm).map(([key, value]) => [key, String(value)]));
      await apiRequest("/api/v1/admin/store-settings/contact", { method: "PUT", body });
      toast.success(c.saved);
    } catch (error) { toast.error(error instanceof Error ? error.message : c.failed); }
    finally { setSaving(false); }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(c.confirm)) return;
    try {
      const route = kind === "banners" && row.__type === "slider" ? `${base.banners}/sliders/${row.id}` : `${base[kind]}/${row.id}`;
      await apiRequest(route, { method: "DELETE" }); toast.success(c.deleted); await load();
    } catch (error) { toast.error(error instanceof Error ? error.message : c.failed); }
  };

  const title = c[kind];
  const fields = useMemo(() => {
    if (kind === "articles") return <>
      <Input label={c.title} value={String(form.title)} onChange={(v) => setForm((s) => ({ ...s, title: v }))} required />
      <Input label={c.slug} value={String(form.slug)} onChange={(v) => setForm((s) => ({ ...s, slug: v }))} />
      <Input label={c.summary} value={String(form.summary)} onChange={(v) => setForm((s) => ({ ...s, summary: v }))} />
      <Input label={c.author} value={String(form.author)} onChange={(v) => setForm((s) => ({ ...s, author: v }))} />
      <Input label={c.image} value={String(form.image)} onChange={(v) => setForm((s) => ({ ...s, image: v }))} />
      <label className="grid gap-1 text-sm md:col-span-2"><span>{c.content}</span><textarea rows={12} value={String(form.content)} onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))} className="rounded-xl border border-input bg-background p-3" /></label>
      <Check label={c.published} value={Boolean(form.published)} onChange={(v) => setForm((s) => ({ ...s, published: v }))} />
    </>;
    if (kind === "banners") return <>
      {!editing && <label className="grid gap-1 text-sm"><span>{c.type}</span><select value={recordType} onChange={(e) => setRecordType(e.target.value as "banner" | "slider")} className="h-10 rounded-xl border border-input bg-background px-3"><option value="banner">{c.banner}</option><option value="slider">{c.slider}</option></select></label>}
      <Input label={c.title} value={String(form.title)} onChange={(v) => setForm((s) => ({ ...s, title: v }))} required />
      <Input label={c.subtitle} value={String(form.subtitle)} onChange={(v) => setForm((s) => ({ ...s, subtitle: v }))} />
      <Input label={c.image} value={String(form.image)} onChange={(v) => setForm((s) => ({ ...s, image: v }))} required />
      <Input label={c.mobileImage} value={String(form.mobileImage)} onChange={(v) => setForm((s) => ({ ...s, mobileImage: v }))} />
      <Input label={c.target} value={String(form.target)} onChange={(v) => setForm((s) => ({ ...s, target: v }))} />
      {recordType === "slider" ? <Input label={c.button} value={String(form.button)} onChange={(v) => setForm((s) => ({ ...s, button: v }))} /> : <label className="grid gap-1 text-sm"><span>{c.placement}</span><select value={String(form.placement)} onChange={(e) => setForm((s) => ({ ...s, placement: e.target.value }))} className="h-10 rounded-xl border border-input bg-background px-3"><option value="1">HomeTop</option><option value="2">HomeMiddle</option><option value="3">HomeBottom</option><option value="4">CategoryTop</option><option value="5">Sidebar</option></select></label>}
      <Input label={c.order} type="number" value={String(form.order)} onChange={(v) => setForm((s) => ({ ...s, order: v }))} />
      <Input label={c.start} value={String(form.start)} onChange={(v) => setForm((s) => ({ ...s, start: v }))} />
      <Input label={c.end} value={String(form.end)} onChange={(v) => setForm((s) => ({ ...s, end: v }))} />
      <Check label={c.active} value={Boolean(form.active)} onChange={(v) => setForm((s) => ({ ...s, active: v }))} />
    </>;
    return <>
      <Input label={c.key} value={String(form.key)} onChange={(v) => setForm((s) => ({ ...s, key: v }))} required disabled={Boolean(editing)} />
      <Input label={c.group} value={String(form.group)} onChange={(v) => setForm((s) => ({ ...s, group: v }))} />
      <Input label={c.descriptionField} value={String(form.description)} onChange={(v) => setForm((s) => ({ ...s, description: v }))} />
      <label className="grid gap-1 text-sm md:col-span-2"><span>{c.value}</span><textarea rows={14} value={String(form.value)} onChange={(e) => setForm((s) => ({ ...s, value: e.target.value }))} className="rounded-xl border border-input bg-background p-3 font-mono text-xs" /></label>
      <p className="text-xs leading-6 text-muted-foreground md:col-span-2">{c.jsonHint}</p>
      <Check label={c.public} value={Boolean(form.public)} onChange={(v) => setForm((s) => ({ ...s, public: v }))} />
    </>;
  }, [kind, form, editing, recordType, c]);

  return <>
    <PageHeader title={title} description={c.description} crumbs={[{ label: title }]} />
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-muted-foreground">{rows.length} records</span>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm"><RefreshCw className="size-4" />{c.refresh}</button>
          <button type="button" onClick={() => beginEdit()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm text-primary-foreground"><Plus className="size-4" />{c.add}</button>
        </div>
      </div>
      {open && <form onSubmit={save} className="grid gap-3 rounded-xl border border-border bg-muted/30 p-4 md:grid-cols-2">
        {fields}
        <div className="flex gap-2 md:col-span-2"><button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm text-primary-foreground"><Save className="size-4" />{saving ? "…" : c.save}</button><button type="button" onClick={() => { setOpen(false); setEditing(null); }} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm"><X className="size-4" />{c.cancel}</button></div>
      </form>}
      {kind === "store-settings" && <form onSubmit={saveContact} className="grid gap-3 rounded-xl border border-border p-4 md:grid-cols-2">
        <h3 className="font-semibold md:col-span-2">{locale === "fa" ? "اطلاعات تماس و مشاوره" : locale === "ar" ? "بيانات الاتصال والاستشارة" : "Contact & consultation details"}</h3>
        {(["title", "phone", "supportPhone", "email", "address", "workingHours", "instagramUrl", "telegramUrl", "whatsAppNumber"] as const).map((key) => <Input key={key} label={key} required={key === "title"} value={String(contactForm[key] ?? "")} onChange={(value) => setContactForm((s) => ({ ...s, [key]: value }))} />)}
        <div className="md:col-span-2"><button disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm text-primary-foreground"><Save className="size-4" />{c.save}</button></div>
      </form>}
      {loading ? <div className="py-16 text-center text-sm text-muted-foreground">{c.loading}</div> : rows.length === 0 ? <div className="py-16 text-center text-sm text-muted-foreground">{c.empty}</div> : <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[680px] text-sm"><thead className="bg-muted/60"><tr>{(kind === "articles" ? [c.title, c.slug, c.published] : kind === "banners" ? [c.type, c.title, c.placement, c.active] : [c.key, c.group, c.value]).map((h) => <th key={h} className="px-4 py-3 text-start">{h}</th>)}<th className="px-4 py-3 text-end">{c.edit}</th></tr></thead><tbody className="divide-y divide-border">{rows.map((row) => <tr key={row.id} className="hover:bg-muted/30">{kind === "articles" ? <><td className="px-4 py-3">{row.title}</td><td className="px-4 py-3">{row.slug}</td><td className="px-4 py-3">{row.isPublished ? c.published : "Draft"}</td></> : kind === "banners" ? <><td className="px-4 py-3">{row.__type === "slider" ? c.slider : c.banner}</td><td className="px-4 py-3">{row.title}</td><td className="px-4 py-3">{row.placement ?? "—"}</td><td className="px-4 py-3">{row.isActive ? c.active : "—"}</td></> : <><td className="px-4 py-3">{row.key}</td><td className="px-4 py-3">{row.group}</td><td className="max-w-xl truncate px-4 py-3">{row.value}</td></>}<td className="px-4 py-3"><div className="flex justify-end gap-1"><button type="button" onClick={() => beginEdit(row)} className="rounded-lg p-2 text-primary hover:bg-primary/10"><Pencil className="size-4" /></button>{kind !== "store-settings" && <button type="button" onClick={() => void remove(row)} className="rounded-lg p-2 text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>}</div></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}

function Input({ label, value, onChange, required = false, type = "text", disabled = false }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; type?: string; disabled?: boolean }) {
  return <label className="grid gap-1 text-sm"><span>{label}</span><input type={type} value={value} required={required} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-xl border border-input bg-background px-3 disabled:opacity-60" /></label>;
}
function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
}
