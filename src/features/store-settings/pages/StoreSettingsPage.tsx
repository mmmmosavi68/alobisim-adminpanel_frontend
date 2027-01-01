import { FileText, Loader2, Pencil, Phone, Plus, Save, Settings, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  deleteStorePolicy,
  getPublicContactInfo,
  listStorePolicies,
  listStoreSettings,
  upsertContactInfo,
  upsertStorePolicy,
  upsertStoreSetting,
} from "@/services/content.service";
import type {
  ContactInfoDto,
  StorePolicyDto,
  StoreSettingDto,
  UpsertStorePolicyDto,
  UpsertStoreSettingDto,
} from "@/types/ecommerce";

const INITIAL_SETTING: UpsertStoreSettingDto = {
  key: "",
  value: "",
  group: "General",
  description: "",
  isPublic: true,
};

const INITIAL_POLICY: UpsertStorePolicyDto = {
  title: "",
  slug: "",
  policyType: "General",
  content: "",
  displayOrder: 0,
  isActive: true,
};

export function StoreSettingsPage() {
  const { formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const { allowed: canGetPolicies } = usePermission("AdminStoreSettings", "GetPolicies");
  const { allowed: canUpsertContact } = usePermission("AdminStoreSettings", "UpsertContact");

  const settingsData = useRemoteData("store-settings-list", (signal) =>
    listStoreSettings(undefined, signal),
  );
  const policiesData = useRemoteData(
    canGetPolicies ? "store-policies-list" : null,
    listStorePolicies,
  );
  const contactData = useRemoteData("store-contact-info", getPublicContactInfo);

  // Setting dialog
  const [setOpen, setSetOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [setForm, setSetForm] = useState<UpsertStoreSettingDto>(INITIAL_SETTING);
  const [setSaving, setSetSaving] = useState(false);
  const [setError, setSetError] = useState<string | null>(null);

  // Contact form (overrides only; defaults come from loaded contactData)
  const [contactDraft, setContactDraft] = useState<ContactInfoDto | null>(null);
  const contact: ContactInfoDto = contactDraft ?? {
    title: contactData.data?.title ?? "",
    phone: contactData.data?.phone ?? "",
    supportPhone: contactData.data?.supportPhone ?? "",
    email: contactData.data?.email ?? "",
    address: contactData.data?.address ?? "",
    workingHours: contactData.data?.workingHours ?? "",
    instagramUrl: contactData.data?.instagramUrl ?? "",
    telegramUrl: contactData.data?.telegramUrl ?? "",
    whatsAppNumber: contactData.data?.whatsAppNumber ?? "",
    latitude: contactData.data?.latitude ?? null,
    longitude: contactData.data?.longitude ?? null,
  };
  const setContact = (updater: (prev: ContactInfoDto) => ContactInfoDto) => {
    setContactDraft((prev) => updater(prev ?? contact));
  };
  const [contactSaving, setContactSaving] = useState(false);

  // Policy dialog
  const [polOpen, setPolOpen] = useState(false);
  const [editingPol, setEditingPol] = useState<StorePolicyDto | null>(null);
  const [polForm, setPolForm] = useState<UpsertStorePolicyDto>(INITIAL_POLICY);
  const [polSaving, setPolSaving] = useState(false);
  const [polError, setPolError] = useState<string | null>(null);
  const [deletePolTarget, setDeletePolTarget] = useState<StorePolicyDto | null>(null);

  function openCreateSetting() {
    setEditingKey(null);
    setSetForm(INITIAL_SETTING);
    setSetError(null);
    setSetOpen(true);
  }

  function openEditSetting(row: StoreSettingDto) {
    setEditingKey(row.key);
    setSetForm({
      key: row.key,
      value: row.value,
      group: row.group,
      description: row.description ?? "",
      isPublic: row.isPublic,
    });
    setSetError(null);
    setSetOpen(true);
  }

  async function saveSetting(event: FormEvent) {
    event.preventDefault();
    if (!setForm.key.trim()) {
      setSetError("کلید تنظیم الزامی است.");
      return;
    }
    setSetSaving(true);
    setSetError(null);
    try {
      await upsertStoreSetting({
        key: setForm.key.trim(),
        value: setForm.value,
        group: setForm.group.trim() || "General",
        description: setForm.description?.trim() || null,
        isPublic: setForm.isPublic,
      });
      toast.success("تنظیم فروشگاه ذخیره شد.");
      setSetOpen(false);
      settingsData.reload();
    } catch (err) {
      setSetError(errorText(err));
    } finally {
      setSetSaving(false);
    }
  }

  async function saveContact(event: FormEvent) {
    event.preventDefault();
    if (!contact.title.trim()) {
      toast.error("عنوان فروشگاه در اطلاعات تماس الزامی است.");
      return;
    }
    setContactSaving(true);
    try {
      await upsertContactInfo({
        ...contact,
        title: contact.title.trim(),
        phone: contact.phone?.trim() || null,
        supportPhone: contact.supportPhone?.trim() || null,
        email: contact.email?.trim() || null,
        address: contact.address?.trim() || null,
        workingHours: contact.workingHours?.trim() || null,
        instagramUrl: contact.instagramUrl?.trim() || null,
        telegramUrl: contact.telegramUrl?.trim() || null,
        whatsAppNumber: contact.whatsAppNumber?.trim() || null,
      });
      toast.success("اطلاعات تماس ذخیره شد.");
      setContactDraft(null);
      contactData.reload();
    } catch (err) {
      notifyError(err);
    } finally {
      setContactSaving(false);
    }
  }

  function openCreatePolicy() {
    setEditingPol(null);
    setPolForm(INITIAL_POLICY);
    setPolError(null);
    setPolOpen(true);
  }

  function openEditPolicy(row: StorePolicyDto) {
    setEditingPol(row);
    setPolForm({
      title: row.title,
      slug: row.slug ?? "",
      policyType: row.policyType,
      content: row.content ?? "",
      displayOrder: row.displayOrder,
      isActive: row.isActive,
    });
    setPolError(null);
    setPolOpen(true);
  }

  async function savePolicy(event: FormEvent) {
    event.preventDefault();
    if (!polForm.title.trim() || !polForm.policyType.trim()) {
      setPolError("عنوان و نوع صفحه الزامی است.");
      return;
    }
    setPolSaving(true);
    setPolError(null);
    try {
      await upsertStorePolicy(
        {
          ...polForm,
          title: polForm.title.trim(),
          slug: polForm.slug?.trim() || null,
          policyType: polForm.policyType.trim(),
          content: polForm.content ?? "",
        },
        editingPol?.id,
      );
      toast.success("صفحه قوانین / محتوا ذخیره شد.");
      setPolOpen(false);
      policiesData.reload();
    } catch (err) {
      setPolError(errorText(err));
    } finally {
      setPolSaving(false);
    }
  }

  const settingColumns: DataTableColumn<StoreSettingDto>[] = [
    {
      id: "key",
      header: "کلید تنظیم",
      cell: (row) => (
        <span dir="ltr" className="font-mono text-xs font-semibold">
          {row.key}
        </span>
      ),
    },
    {
      id: "group",
      header: "گروه",
      cell: (row) => <Badge variant="secondary">{row.group}</Badge>,
    },
    {
      id: "value",
      header: "مقدار",
      cell: (row) => (
        <p className="max-w-md truncate font-mono text-xs text-muted-foreground" dir="ltr">
          {row.value}
        </p>
      ),
    },
    {
      id: "isPublic",
      header: "دسترسی",
      cell: (row) => (
        <StatusBadge active={row.isPublic} activeLabel="عمومی" inactiveLabel="داخلی" />
      ),
    },
  ];

  const policyColumns: DataTableColumn<StorePolicyDto>[] = [
    {
      id: "title",
      header: "عنوان صفحه",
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
      id: "type",
      header: "نوع",
      cell: (row) => <Badge variant="secondary">{row.policyType}</Badge>,
    },
    {
      id: "order",
      header: "ترتیب",
      cell: (row) => <span className="tabular-nums">{formatNumber(row.displayOrder)}</span>,
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="تنظیمات فروشگاه، تماس و صفحات قوانین"
        description="مدیریت تنظیمات کلیدی، اطلاعات تماس و شبکه‌های اجتماعی، و صفحات قوانین و مقررات فروشگاه"
        crumbs={[{ label: "تنظیمات فروشگاه" }]}
      />

      <Tabs defaultValue="settings" className="space-y-4">
        <TabsList>
          <TabsTrigger value="settings">
            <Settings className="me-1.5 size-4" aria-hidden />
            تنظیمات عمومی
          </TabsTrigger>
          <TabsTrigger value="contact">
            <Phone className="me-1.5 size-4" aria-hidden />
            اطلاعات تماس
          </TabsTrigger>
          {canGetPolicies ? (
            <TabsTrigger value="policies">
              <FileText className="me-1.5 size-4" aria-hidden />
              صفحات و قوانین
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="settings">
          <DataTable
            columns={settingColumns}
            rows={settingsData.data}
            getRowId={(r) => r.id}
            caption="تنظیمات فروشگاه"
            loading={settingsData.loading}
            failed={settingsData.failed}
            onRetry={settingsData.reload}
            searchText={(r) => [r.key, r.group, r.value, r.description]}
            toolbar={
              <Can controller="AdminStoreSettings" action="Upsert">
                <Button size="sm" onClick={openCreateSetting}>
                  <Plus className="size-4" aria-hidden />
                  افزودن / ثبت تنظیم
                </Button>
              </Can>
            }
            actions={(row) => (
              <Can controller="AdminStoreSettings" action="Upsert">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => openEditSetting(row)}
                >
                  <Pencil className="size-4" aria-hidden />
                </Button>
              </Can>
            )}
            empty={{
              icon: <Settings className="size-5" aria-hidden />,
              title: "تنظیمی ثبت نشده است",
              description: "کلیدهای تنظیمات فروشگاه را از این بخش مدیریت کنید.",
            }}
          />
        </TabsContent>

        <TabsContent value="contact">
          <form onSubmit={(e) => void saveContact(e)} className="surface space-y-4 p-5 sm:p-6">
            <h3 className="font-semibold">اطلاعات تماس، نشانی و شبکه‌های اجتماعی</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>عنوان فروشگاه *</Label>
                <Input
                  value={contact.title}
                  onChange={(e) => setContact((s) => ({ ...s, title: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>تلفن اصلی</Label>
                <Input
                  dir="ltr"
                  value={contact.phone ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, phone: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>تلفن پشتیبانی</Label>
                <Input
                  dir="ltr"
                  value={contact.supportPhone ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, supportPhone: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>ایمیل</Label>
                <Input
                  dir="ltr"
                  value={contact.email ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, email: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>نشانی فروشگاه</Label>
                <Input
                  value={contact.address ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, address: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>ساعات کاری</Label>
                <Input
                  value={contact.workingHours ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, workingHours: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>شماره واتساپ</Label>
                <Input
                  dir="ltr"
                  value={contact.whatsAppNumber ?? ""}
                  onChange={(e) =>
                    setContact((s) => ({ ...s, whatsAppNumber: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>اینستاگرام</Label>
                <Input
                  dir="ltr"
                  value={contact.instagramUrl ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, instagramUrl: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>تلگرام</Label>
                <Input
                  dir="ltr"
                  value={contact.telegramUrl ?? ""}
                  onChange={(e) => setContact((s) => ({ ...s, telegramUrl: e.target.value }))}
                />
              </div>
            </div>
            {canUpsertContact ? (
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={contactSaving}>
                  {contactSaving ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Save className="size-4" aria-hidden />
                  )}
                  ذخیره اطلاعات تماس
                </Button>
              </div>
            ) : null}
          </form>
        </TabsContent>

        {canGetPolicies ? (
          <TabsContent value="policies">
            <DataTable
              columns={policyColumns}
              rows={policiesData.data}
              getRowId={(r) => r.id}
              caption="صفحات قوانین و محتوای ایستا"
              loading={policiesData.loading}
              failed={policiesData.failed}
              onRetry={policiesData.reload}
              searchText={(r) => [r.title, r.slug, r.policyType]}
              toolbar={
                <Can controller="AdminStoreSettings" action="UpsertPolicy">
                  <Button size="sm" onClick={openCreatePolicy}>
                    <Plus className="size-4" aria-hidden />
                    افزودن صفحه
                  </Button>
                </Can>
              }
              actions={(row) => (
                <div className="inline-flex items-center gap-1">
                  <Can controller="AdminStoreSettings" action="UpsertPolicy">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditPolicy(row)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </Can>
                  <Can controller="AdminStoreSettings" action="DeletePolicy">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeletePolTarget(row)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              )}
              empty={{
                icon: <FileText className="size-5" aria-hidden />,
                title: "صفحه‌ای ثبت نشده است",
                description: "صفحات قوانین، حریم خصوصی و رویه بازگشت کالا را ثبت کنید.",
              }}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      {/* Upsert Setting Dialog */}
      <FormDialog
        open={setOpen}
        onOpenChange={(open) => {
          if (!setSaving) setSetOpen(open);
        }}
        title={editingKey ? `ویرایش تنظیم ${editingKey}` : "ثبت تنظیم جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void saveSetting(e)} className="space-y-4">
          <FormAlert message={setError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>کلید تنظیم *</Label>
              <Input
                dir="ltr"
                value={setForm.key}
                onChange={(e) => setSetForm((s) => ({ ...s, key: e.target.value }))}
                disabled={Boolean(editingKey)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>گروه</Label>
              <Input
                value={setForm.group}
                onChange={(e) => setSetForm((s) => ({ ...s, group: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>توضیحات</Label>
              <Input
                value={setForm.description ?? ""}
                onChange={(e) => setSetForm((s) => ({ ...s, description: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>مقدار / JSON</Label>
              <textarea
                rows={8}
                dir="ltr"
                value={setForm.value}
                onChange={(e) => setSetForm((s) => ({ ...s, value: e.target.value }))}
                className="w-full rounded-lg border border-input bg-background p-3 font-mono text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={setForm.isPublic}
                onCheckedChange={(v) => setSetForm((s) => ({ ...s, isPublic: Boolean(v) }))}
              />
              عمومی (قابل دریافت در ویترین فروشگاه)
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSetOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={setSaving}>
              {setSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Upsert Policy Dialog */}
      <FormDialog
        open={polOpen}
        onOpenChange={(open) => {
          if (!polSaving) setPolOpen(open);
        }}
        title={editingPol ? `ویرایش صفحه «${editingPol.title}»` : "افزودن صفحه / قانون جدید"}
        size="xl"
      >
        <form onSubmit={(e) => void savePolicy(e)} className="space-y-4">
          <FormAlert message={polError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان *</Label>
              <Input
                value={polForm.title}
                onChange={(e) => setPolForm((s) => ({ ...s, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>نامک (Slug)</Label>
              <Input
                dir="ltr"
                value={polForm.slug ?? ""}
                onChange={(e) => setPolForm((s) => ({ ...s, slug: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>نوع صفحه (PolicyType) *</Label>
              <Input
                value={polForm.policyType}
                onChange={(e) => setPolForm((s) => ({ ...s, policyType: e.target.value }))}
                placeholder="Terms / Privacy / Return / Warranty"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                value={polForm.displayOrder}
                onChange={(e) =>
                  setPolForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>متن صفحه</Label>
              <textarea
                rows={8}
                value={polForm.content ?? ""}
                onChange={(e) => setPolForm((s) => ({ ...s, content: e.target.value }))}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={polForm.isActive}
                onCheckedChange={(v) => setPolForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setPolOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={polSaving}>
              {polSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deletePolTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeletePolTarget(null);
        }}
        title="حذف صفحه"
        description={`آیا از حذف صفحه «${deletePolTarget?.title ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deletePolTarget) return;
          await deleteStorePolicy(deletePolTarget.id);
          toast.success("صفحه حذف شد.");
          setDeletePolTarget(null);
          policiesData.reload();
        }}
      />
    </div>
  );
}
