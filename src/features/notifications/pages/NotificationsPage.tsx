import { Bell, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormAlert } from "@/components/shared/form-alert";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import { listCustomers, sendCustomerNotification } from "@/services/commerce.service";

export function NotificationsPage() {
  const { formatNumber } = useI18n();
  const { errorText } = useApiError();
  const { allowed: canCustomers } = usePermission("AdminCustomers", "Get");

  const customersData = useRemoteData(
    canCustomers ? "notifications-customers" : null,
    (signal) => listCustomers({ page: 1, pageSize: 100, isActive: true }, signal),
  );

  const [sendToAll, setSendToAll] = useState(true);
  const [customerId, setCustomerId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastSentCount, setLastSentCount] = useState<number | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError("عنوان و متن اعلان الزامی است.");
      return;
    }
    if (!sendToAll && !customerId) {
      setError("لطفاً مشتری مورد نظر را انتخاب کنید.");
      return;
    }
    setError(null);
    setConfirmOpen(true);
  }

  async function executeSend() {
    const res = await sendCustomerNotification({
      customerId: sendToAll ? null : customerId,
      title: title.trim(),
      body: body.trim(),
    });
    setLastSentCount(res.recipients);
    toast.success(`اعلان برای ${formatNumber(res.recipients)} مشتری ارسال شد.`);
    setTitle("");
    setBody("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="ارسال اعلان به مشتریان"
        description="ارسال پیام و اعلان درون‌برنامه‌ای به یک مشتری مشخص یا تمامی مشتریان فعال فروشگاه"
        crumbs={[{ label: "اعلان‌های مشتریان" }]}
      />

      <section className="surface max-w-2xl space-y-5 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <Bell className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-semibold">ارسال اعلان جدید</h2>
            <p className="text-xs text-muted-foreground">
              اعلان‌ها در پنل کاربری مشتریان نمایش داده می‌شوند.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormAlert message={error} />

          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={sendToAll}
              onCheckedChange={(v) => setSendToAll(Boolean(v))}
            />
            ارسال همگانی به تمامی مشتریان فعال
          </label>

          {!sendToAll ? (
            <div className="space-y-1.5">
              <Label>انتخاب مشتری</Label>
              {canCustomers ? (
                <SearchableSelect<string>
                  value={customerId || null}
                  onChange={setCustomerId}
                  options={(customersData.data?.items ?? []).map((c) => ({
                    value: c.id,
                    label: `${c.fullName || c.userName} (${c.phoneNumber || c.emailAddress || ""})`,
                  }))}
                  placeholder="مشتری را انتخاب کنید…"
                />
              ) : (
                <Input
                  dir="ltr"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  placeholder="Customer GUID"
                />
              )}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="notif-title">عنوان اعلان *</Label>
            <Input
              id="notif-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notif-body">متن اعلان *</Label>
            <textarea
              id="notif-body"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={2000}
              required
              className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {lastSentCount !== null ? (
              <span className="text-xs text-success">
                آخرین ارسال: {formatNumber(lastSentCount)} گیرنده
              </span>
            ) : (
              <span />
            )}
            <Button type="submit">
              <Send className="size-4" aria-hidden />
              ارسال اعلان
            </Button>
          </div>
        </form>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="تأیید ارسال اعلان"
        description={
          sendToAll
            ? "این اعلان برای تمامی مشتریان فعال فروشگاه ارسال شود؟"
            : "این اعلان برای مشتری انتخاب‌شده ارسال شود؟"
        }
        confirmLabel="ارسال اعلان"
        variant="default"
        onConfirm={async () => {
          try {
            await executeSend();
          } catch (err) {
            setError(errorText(err));
            throw err;
          }
        }}
      />
    </div>
  );
}
