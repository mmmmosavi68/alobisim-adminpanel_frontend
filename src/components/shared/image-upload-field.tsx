import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { API_BASE_URL } from "@/lib/api/client";
import { uploadMediaImage } from "@/services/catalog.service";

type ImageUploadFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (url: string) => void;
  category?: string;
  placeholder?: string;
  required?: boolean;
};

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  const normalized = url.startsWith("/") ? url : `/${url}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

export function ImageUploadField({
  id,
  label,
  value,
  onChange,
  category = "products",
  placeholder = "https://... یا آپلود تصویر",
  required = false,
}: ImageUploadFieldProps) {
  const { notifyError } = useApiError();
  const { allowed: canUpload } = usePermission("AdminMedia", "Upload");
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    try {
      const uploaded = await uploadMediaImage(file, category);
      onChange(uploaded.publicUrl);
      toast.success("تصویر با موفقیت بارگذاری شد.");
    } catch (error) {
      notifyError(error);
    } finally {
      setUploading(false);
    }
  }

  const previewSrc = resolveMediaUrl(value);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? <span className="ms-1 text-destructive">*</span> : null}
      </Label>

      <div className="flex items-center gap-2">
        <Input
          id={id}
          dir="ltr"
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="font-mono text-xs"
        />

        {canUpload ? (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="shrink-0"
            >
              {uploading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Upload className="size-4" aria-hidden />
              )}
              آپلود
            </Button>
          </>
        ) : null}

        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange("")}
            aria-label="پاک کردن تصویر"
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        ) : null}
      </div>

      {previewSrc ? (
        <div className="mt-1.5 flex items-center gap-3 rounded-lg border bg-muted/30 p-2">
          <img
            src={previewSrc}
            alt={label}
            className="size-12 rounded-md border bg-background object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
            {value}
          </span>
        </div>
      ) : (
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ImageIcon className="size-3.5" aria-hidden />
          {canUpload ? "می‌توانید آدرس تصویر را وارد کنید یا فایل آپلود نمایید." : "آدرس تصویر را وارد کنید."}
        </p>
      )}
    </div>
  );
}
