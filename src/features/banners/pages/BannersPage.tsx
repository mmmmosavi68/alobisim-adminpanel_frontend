import { Images, Loader2, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { ImageUploadField, resolveMediaUrl } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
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
import { BANNER_PLACEMENT_LABELS } from "@/lib/constants/ecommerce-labels";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createBanner,
  createSlider,
  deleteBanner,
  deleteSlider,
  listBanners,
  listSliders,
  updateBanner,
  updateSlider,
} from "@/services/content.service";
import {
  BannerPlacement,
  type BannerDto,
  type CreateBannerDto,
  type CreateSliderDto,
  type SliderDto,
} from "@/types/ecommerce";

const INITIAL_BANNER: CreateBannerDto = {
  title: "",
  subtitle: "",
  imageUrl: "",
  mobileImageUrl: "",
  targetUrl: "",
  placement: BannerPlacement.HomeTop,
  displayOrder: 0,
  startsAtUtc: null,
  endsAtUtc: null,
  isActive: true,
};

const INITIAL_SLIDER: CreateSliderDto = {
  title: "",
  subtitle: "",
  buttonText: "",
  imageUrl: "",
  mobileImageUrl: "",
  targetUrl: "",
  displayOrder: 0,
  startsAtUtc: null,
  endsAtUtc: null,
  isActive: true,
};

export function BannersPage() {
  const { formatNumber } = useI18n();
  const { errorText } = useApiError();

  const { allowed: canBanners } = usePermission("AdminBanners", "GetBanners");
  const { allowed: canSliders } = usePermission("AdminBanners", "GetSliders");

  const [bPage, setBPage] = useState(1);
  const [sPage, setSPage] = useState(1);

  const bannersData = useRemoteData(
    canBanners ? `banners:${bPage}` : null,
    (signal) => listBanners({ page: bPage, pageSize: 20 }, signal),
  );
  const slidersData = useRemoteData(
    canSliders ? `sliders:${sPage}` : null,
    (signal) => listSliders({ page: sPage, pageSize: 20 }, signal),
  );

  // Banner dialog
  const [bOpen, setBOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerDto | null>(null);
  const [bForm, setBForm] = useState<CreateBannerDto>(INITIAL_BANNER);
  const [bSaving, setBSaving] = useState(false);
  const [bError, setBError] = useState<string | null>(null);
  const [deleteBannerTarget, setDeleteBannerTarget] = useState<BannerDto | null>(null);

  // Slider dialog
  const [sOpen, setSOpen] = useState(false);
  const [editingSlider, setEditingSlider] = useState<SliderDto | null>(null);
  const [sForm, setSForm] = useState<CreateSliderDto>(INITIAL_SLIDER);
  const [sSaving, setSSaving] = useState(false);
  const [sError, setSError] = useState<string | null>(null);
  const [deleteSliderTarget, setDeleteSliderTarget] = useState<SliderDto | null>(null);

  function openCreateBanner() {
    setEditingBanner(null);
    setBForm(INITIAL_BANNER);
    setBError(null);
    setBOpen(true);
  }

  function openEditBanner(row: BannerDto) {
    setEditingBanner(row);
    setBForm({
      title: row.title,
      subtitle: row.subtitle ?? "",
      imageUrl: row.imageUrl,
      mobileImageUrl: row.mobileImageUrl ?? "",
      targetUrl: row.targetUrl ?? "",
      placement: row.placement,
      displayOrder: row.displayOrder,
      startsAtUtc: row.startsAtUtc ?? null,
      endsAtUtc: row.endsAtUtc ?? null,
      isActive: row.isActive,
    });
    setBError(null);
    setBOpen(true);
  }

  async function saveBanner(event: FormEvent) {
    event.preventDefault();
    if (!bForm.title.trim() || !bForm.imageUrl.trim()) {
      setBError("عنوان و تصویر بنر الزامی است.");
      return;
    }
    setBSaving(true);
    setBError(null);
    try {
      const payload: CreateBannerDto = {
        ...bForm,
        title: bForm.title.trim(),
        subtitle: bForm.subtitle?.trim() || null,
        imageUrl: bForm.imageUrl.trim(),
        mobileImageUrl: bForm.mobileImageUrl?.trim() || null,
        targetUrl: bForm.targetUrl?.trim() || null,
      };
      if (editingBanner) {
        await updateBanner(editingBanner.id, payload);
        toast.success("بنر ویرایش شد.");
      } else {
        await createBanner(payload);
        toast.success("بنر جدید ایجاد شد.");
      }
      setBOpen(false);
      bannersData.reload();
    } catch (err) {
      setBError(errorText(err));
    } finally {
      setBSaving(false);
    }
  }

  function openCreateSlider() {
    setEditingSlider(null);
    setSForm(INITIAL_SLIDER);
    setSError(null);
    setSOpen(true);
  }

  function openEditSlider(row: SliderDto) {
    setEditingSlider(row);
    setSForm({
      title: row.title,
      subtitle: row.subtitle ?? "",
      buttonText: row.buttonText ?? "",
      imageUrl: row.imageUrl,
      mobileImageUrl: row.mobileImageUrl ?? "",
      targetUrl: row.targetUrl ?? "",
      displayOrder: row.displayOrder,
      startsAtUtc: row.startsAtUtc ?? null,
      endsAtUtc: row.endsAtUtc ?? null,
      isActive: row.isActive,
    });
    setSError(null);
    setSOpen(true);
  }

  async function saveSlider(event: FormEvent) {
    event.preventDefault();
    if (!sForm.title.trim() || !sForm.imageUrl.trim()) {
      setSError("عنوان و تصویر اسلایدر الزامی است.");
      return;
    }
    setSSaving(true);
    setSError(null);
    try {
      const payload: CreateSliderDto = {
        ...sForm,
        title: sForm.title.trim(),
        subtitle: sForm.subtitle?.trim() || null,
        buttonText: sForm.buttonText?.trim() || null,
        imageUrl: sForm.imageUrl.trim(),
        mobileImageUrl: sForm.mobileImageUrl?.trim() || null,
        targetUrl: sForm.targetUrl?.trim() || null,
      };
      if (editingSlider) {
        await updateSlider(editingSlider.id, payload);
        toast.success("اسلایدر ویرایش شد.");
      } else {
        await createSlider(payload);
        toast.success("اسلایدر جدید ایجاد شد.");
      }
      setSOpen(false);
      slidersData.reload();
    } catch (err) {
      setSError(errorText(err));
    } finally {
      setSSaving(false);
    }
  }

  const bannerColumns: DataTableColumn<BannerDto>[] = [
    {
      id: "banner",
      header: "بنر",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={resolveMediaUrl(row.imageUrl)}
            alt={row.title}
            className="h-10 w-16 rounded border object-cover"
          />
          <div>
            <p className="font-medium">{row.title}</p>
            <p className="text-xs text-muted-foreground">{row.subtitle || "—"}</p>
          </div>
        </div>
      ),
    },
    {
      id: "placement",
      header: "محل نمایش",
      cell: (row) => (
        <Badge variant="secondary">
          {BANNER_PLACEMENT_LABELS[row.placement] ?? row.placement}
        </Badge>
      ),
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

  const sliderColumns: DataTableColumn<SliderDto>[] = [
    {
      id: "slider",
      header: "اسلایدر",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={resolveMediaUrl(row.imageUrl)}
            alt={row.title}
            className="h-10 w-16 rounded border object-cover"
          />
          <div>
            <p className="font-medium">{row.title}</p>
            <p className="text-xs text-muted-foreground">{row.subtitle || "—"}</p>
          </div>
        </div>
      ),
    },
    {
      id: "button",
      header: "متن دکمه",
      hideOnMobile: true,
      cell: (row) => row.buttonText || "—",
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
        title="مدیریت بنرها و اسلایدرها"
        description="تنظیم بنرهای تبلیغاتی و اسلایدرهای صفحه اصلی فروشگاه"
        crumbs={[{ label: "بنرها و اسلایدرها" }]}
      />

      <Tabs defaultValue={canBanners ? "banners" : "sliders"} className="space-y-4">
        <TabsList>
          {canBanners ? (
            <TabsTrigger value="banners">
              <Images className="me-1.5 size-4" aria-hidden />
              بنرها
            </TabsTrigger>
          ) : null}
          {canSliders ? (
            <TabsTrigger value="sliders">
              <SlidersHorizontal className="me-1.5 size-4" aria-hidden />
              اسلایدرها
            </TabsTrigger>
          ) : null}
        </TabsList>

        {canBanners ? (
          <TabsContent value="banners">
            <DataTable
              columns={bannerColumns}
              rows={bannersData.data?.items}
              getRowId={(r) => r.id}
              caption="فهرست بنرها"
              loading={bannersData.loading}
              failed={bannersData.failed}
              onRetry={bannersData.reload}
              searchText={(r) => [r.title, r.subtitle, r.targetUrl]}
              toolbar={
                <Can controller="AdminBanners" action="CreateBanner">
                  <Button size="sm" onClick={openCreateBanner}>
                    <Plus className="size-4" aria-hidden />
                    افزودن بنر
                  </Button>
                </Can>
              }
              serverPagination={
                bannersData.data
                  ? {
                      page: bannersData.data.pageNumber,
                      pageSize: bannersData.data.pageSize,
                      total: bannersData.data.totalCount,
                      onPageChange: setBPage,
                    }
                  : undefined
              }
              actions={(row) => (
                <div className="inline-flex items-center gap-1">
                  <Can controller="AdminBanners" action="UpdateBanner">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditBanner(row)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </Can>
                  <Can controller="AdminBanners" action="DeleteBanner">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeleteBannerTarget(row)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              )}
              empty={{
                icon: <Images className="size-5" aria-hidden />,
                title: "بنری ثبت نشده است",
                description: "برای بخش‌های فروشگاه بنر تبلیغاتی اضافه کنید.",
              }}
            />
          </TabsContent>
        ) : null}

        {canSliders ? (
          <TabsContent value="sliders">
            <DataTable
              columns={sliderColumns}
              rows={slidersData.data?.items}
              getRowId={(r) => r.id}
              caption="فهرست اسلایدرها"
              loading={slidersData.loading}
              failed={slidersData.failed}
              onRetry={slidersData.reload}
              searchText={(r) => [r.title, r.subtitle, r.buttonText]}
              toolbar={
                <Can controller="AdminBanners" action="CreateSlider">
                  <Button size="sm" onClick={openCreateSlider}>
                    <Plus className="size-4" aria-hidden />
                    افزودن اسلایدر
                  </Button>
                </Can>
              }
              serverPagination={
                slidersData.data
                  ? {
                      page: slidersData.data.pageNumber,
                      pageSize: slidersData.data.pageSize,
                      total: slidersData.data.totalCount,
                      onPageChange: setSPage,
                    }
                  : undefined
              }
              actions={(row) => (
                <div className="inline-flex items-center gap-1">
                  <Can controller="AdminBanners" action="UpdateSlider">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditSlider(row)}
                    >
                      <Pencil className="size-4" aria-hidden />
                    </Button>
                  </Can>
                  <Can controller="AdminBanners" action="DeleteSlider">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeleteSliderTarget(row)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              )}
              empty={{
                icon: <SlidersHorizontal className="size-5" aria-hidden />,
                title: "اسلایدری ثبت نشده است",
                description: "اسلایدهای صفحه اصلی فروشگاه را از این بخش مدیریت کنید.",
              }}
            />
          </TabsContent>
        ) : null}
      </Tabs>

      {/* Banner Dialog */}
      <FormDialog
        open={bOpen}
        onOpenChange={(open) => {
          if (!bSaving) setBOpen(open);
        }}
        title={editingBanner ? "ویرایش بنر" : "افزودن بنر جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void saveBanner(e)} className="space-y-4">
          <FormAlert message={bError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان بنر *</Label>
              <Input
                value={bForm.title}
                onChange={(e) => setBForm((s) => ({ ...s, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>زیرعنوان</Label>
              <Input
                value={bForm.subtitle ?? ""}
                onChange={(e) => setBForm((s) => ({ ...s, subtitle: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="bn-img"
                label="تصویر دسکتاپ *"
                value={bForm.imageUrl}
                onChange={(imageUrl) => setBForm((s) => ({ ...s, imageUrl }))}
                category="banners"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="bn-mob"
                label="تصویر موبایل (اختیاری)"
                value={bForm.mobileImageUrl ?? ""}
                onChange={(mobileImageUrl) => setBForm((s) => ({ ...s, mobileImageUrl }))}
                category="banners"
              />
            </div>
            <div className="space-y-1.5">
              <Label>محل نمایش</Label>
              <SearchableSelect<number>
                value={bForm.placement}
                onChange={(v) => setBForm((s) => ({ ...s, placement: v as BannerPlacement }))}
                options={Object.entries(BANNER_PLACEMENT_LABELS).map(([k, label]) => ({
                  value: Number(k),
                  label,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>لینک مقصد</Label>
              <Input
                dir="ltr"
                value={bForm.targetUrl ?? ""}
                onChange={(e) => setBForm((s) => ({ ...s, targetUrl: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>شروع نمایش</Label>
              <DateTimePicker
                value={bForm.startsAtUtc ?? null}
                onChange={(v) => setBForm((s) => ({ ...s, startsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>پایان نمایش</Label>
              <DateTimePicker
                value={bForm.endsAtUtc ?? null}
                onChange={(v) => setBForm((s) => ({ ...s, endsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                value={bForm.displayOrder}
                onChange={(e) =>
                  setBForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <Checkbox
                checked={bForm.isActive}
                onCheckedChange={(v) => setBForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setBOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={bSaving}>
              {bSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره بنر
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Slider Dialog */}
      <FormDialog
        open={sOpen}
        onOpenChange={(open) => {
          if (!sSaving) setSOpen(open);
        }}
        title={editingSlider ? "ویرایش اسلایدر" : "افزودن اسلایدر جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void saveSlider(e)} className="space-y-4">
          <FormAlert message={sError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان اسلایدر *</Label>
              <Input
                value={sForm.title}
                onChange={(e) => setSForm((s) => ({ ...s, title: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>زیرعنوان</Label>
              <Input
                value={sForm.subtitle ?? ""}
                onChange={(e) => setSForm((s) => ({ ...s, subtitle: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="sl-img"
                label="تصویر اسلایدر *"
                value={sForm.imageUrl}
                onChange={(imageUrl) => setSForm((s) => ({ ...s, imageUrl }))}
                category="banners"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField
                id="sl-mob"
                label="تصویر موبایل (اختیاری)"
                value={sForm.mobileImageUrl ?? ""}
                onChange={(mobileImageUrl) => setSForm((s) => ({ ...s, mobileImageUrl }))}
                category="banners"
              />
            </div>
            <div className="space-y-1.5">
              <Label>متن دکمه</Label>
              <Input
                value={sForm.buttonText ?? ""}
                onChange={(e) => setSForm((s) => ({ ...s, buttonText: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>لینک مقصد</Label>
              <Input
                dir="ltr"
                value={sForm.targetUrl ?? ""}
                onChange={(e) => setSForm((s) => ({ ...s, targetUrl: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>شروع نمایش</Label>
              <DateTimePicker
                value={sForm.startsAtUtc ?? null}
                onChange={(v) => setSForm((s) => ({ ...s, startsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>پایان نمایش</Label>
              <DateTimePicker
                value={sForm.endsAtUtc ?? null}
                onChange={(v) => setSForm((s) => ({ ...s, endsAtUtc: v }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                value={sForm.displayOrder}
                onChange={(e) =>
                  setSForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <Checkbox
                checked={sForm.isActive}
                onCheckedChange={(v) => setSForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={sSaving}>
              {sSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره اسلایدر
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteBannerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteBannerTarget(null);
        }}
        title="حذف بنر"
        description={`بنر «${deleteBannerTarget?.title ?? ""}» حذف شود؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteBannerTarget) return;
          await deleteBanner(deleteBannerTarget.id);
          toast.success("بنر حذف شد.");
          setDeleteBannerTarget(null);
          bannersData.reload();
        }}
      />

      <ConfirmDialog
        open={deleteSliderTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteSliderTarget(null);
        }}
        title="حذف اسلایدر"
        description={`اسلایدر «${deleteSliderTarget?.title ?? ""}» حذف شود؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteSliderTarget) return;
          await deleteSlider(deleteSliderTarget.id);
          toast.success("اسلایدر حذف شد.");
          setDeleteSliderTarget(null);
          slidersData.reload();
        }}
      />
    </div>
  );
}
