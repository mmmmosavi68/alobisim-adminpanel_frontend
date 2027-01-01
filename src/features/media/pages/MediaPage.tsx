import { Copy, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { resolveMediaUrl } from "@/components/shared/image-upload-field";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useI18n } from "@/lib/i18n/i18n-context";
import { deleteMediaFile, uploadMediaImage } from "@/services/catalog.service";
import type { UploadedFileDto } from "@/types/ecommerce";

const MEDIA_CATEGORIES = [
  { value: "products", label: "محصولات (products)" },
  { value: "categories", label: "دسته‌بندی‌ها (categories)" },
  { value: "brands", label: "برندها (brands)" },
  { value: "banners", label: "بنرها و اسلایدرها (banners)" },
  { value: "articles", label: "مقالات (articles)" },
  { value: "general", label: "عمومی (general)" },
];

export function MediaPage() {
  const { formatNumber } = useI18n();
  const { notifyError } = useApiError();
  const fileRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState("products");
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<UploadedFileDto[]>([]);
  const [manualKey, setManualKey] = useState("");
  const [deleteKey, setDeleteKey] = useState<string | null>(null);

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    try {
      const results: UploadedFileDto[] = [];
      for (const file of files) {
        const res = await uploadMediaImage(file, category);
        results.push(res);
      }
      setUploaded((prev) => [...results, ...prev]);
      toast.success(`${formatNumber(results.length)} تصویر با موفقیت بارگذاری شد.`);
    } catch (error) {
      notifyError(error);
    } finally {
      setUploading(false);
    }
  }

  async function confirmDelete() {
    if (!deleteKey) return;
    await deleteMediaFile(deleteKey);
    setUploaded((prev) => prev.filter((item) => item.storageKey !== deleteKey));
    if (manualKey === deleteKey) setManualKey("");
    setDeleteKey(null);
    toast.success("فایل از فضای ذخیره‌سازی حذف شد.");
  }

  function copyUrl(url: string) {
    void navigator.clipboard.writeText(url);
    toast.success("آدرس تصویر کپی شد.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="مدیریت رسانه‌ها و بارگذاری تصاویر"
        description="آپلود امن تصاویر فروشگاه و دریافت لینک عمومی فایل‌ها (تا ۱۰ مگابایت)"
        crumbs={[{ label: "مدیریت رسانه‌ها" }]}
      />

      <section className="surface space-y-4 p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-64 space-y-1.5">
            <Label>پوشه / دسته‌بندی فایل</Label>
            <SearchableSelect<string>
              value={category}
              onChange={setCategory}
              options={MEDIA_CATEGORIES}
            />
          </div>

          <Can controller="AdminMedia" action="Upload">
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => void handleFiles(e)}
              />
              <Button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Upload className="size-4" aria-hidden />
                )}
                انتخاب و بارگذاری تصویر
              </Button>
            </div>
          </Can>
        </div>

        <p className="text-xs text-muted-foreground">
          توجه: سرور فایل‌ها برای فهرست کردن کل آرشیو رسانه‌ها سرویس فهرست‌گیری ندارد؛ فایل‌هایی که در این نشست آپلود می‌کنید در زیر نمایش داده می‌شوند و با کلید ذخیره‌سازی (Storage Key) قابل حذف هستند.
        </p>

        {uploaded.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
            <ImageIcon className="mb-2 size-8 opacity-50" aria-hidden />
            هنوز تصویری در این نشست بارگذاری نشده است.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {uploaded.map((file) => (
              <div
                key={file.fileId}
                className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-3"
              >
                <img
                  src={resolveMediaUrl(file.publicUrl)}
                  alt={file.storageKey}
                  className="h-40 w-full rounded-lg border bg-background object-contain"
                />
                <div className="space-y-1 text-xs">
                  <p className="truncate font-mono text-muted-foreground" dir="ltr">
                    {file.publicUrl}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
                    Key: {file.storageKey} ({formatNumber(Math.round(file.sizeBytes / 1024))} KB)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => copyUrl(file.publicUrl)}
                  >
                    <Copy className="size-3.5" aria-hidden />
                    کپی آدرس
                  </Button>
                  <Can controller="AdminMedia" action="Delete">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => setDeleteKey(file.storageKey)}
                      title="حذف فایل"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </Can>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Can controller="AdminMedia" action="Delete">
        <section className="surface space-y-3 p-5">
          <h3 className="text-sm font-semibold">حذف فایل با کلید ذخیره‌سازی (Storage Key)</h3>
          <div className="flex flex-wrap gap-2">
            <Input
              dir="ltr"
              value={manualKey}
              onChange={(e) => setManualKey(e.target.value)}
              placeholder="products/2027/..."
              className="max-w-md font-mono text-xs"
            />
            <Button
              type="button"
              variant="destructive"
              disabled={!manualKey.trim()}
              onClick={() => setDeleteKey(manualKey.trim())}
            >
              <Trash2 className="size-4" aria-hidden />
              حذف فایل
            </Button>
          </div>
        </section>
      </Can>

      <ConfirmDialog
        open={deleteKey !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteKey(null);
        }}
        title="حذف فایل رسانه"
        description={`آیا از حذف فایل «${deleteKey ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف فایل"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
