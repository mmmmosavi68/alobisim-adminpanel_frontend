import { CircleHelp, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { useI18n } from "@/lib/i18n/i18n-context";
import { createFaq, deleteFaq, listFaqs, updateFaq } from "@/services/content.service";
import type { AdminFaqDto, FaqInput } from "@/types/ecommerce";

const INITIAL_FORM: FaqInput = {
  question: "",
  answer: "",
  category: "General",
  displayOrder: 0,
  isActive: true,
};

export function FaqsPage() {
  const { formatNumber } = useI18n();
  const { errorText } = useApiError();

  const { data, loading, failed, reload } = useRemoteData("admin-faqs", listFaqs);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminFaqDto | null>(null);
  const [form, setForm] = useState<FaqInput>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminFaqDto | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(INITIAL_FORM);
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(row: AdminFaqDto) {
    setEditing(row);
    setForm({
      question: row.question,
      answer: row.answer,
      category: row.category,
      displayOrder: row.displayOrder,
      isActive: row.isActive,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) {
      setFormError("پرسش و پاسخ الزامی است.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: FaqInput = {
        ...form,
        question: form.question.trim(),
        answer: form.answer.trim(),
        category: form.category.trim() || "General",
      };
      if (editing) {
        await updateFaq(editing.id, payload);
        toast.success("سؤال متداول ویرایش شد.");
      } else {
        await createFaq(payload);
        toast.success("سؤال متداول جدید اضافه شد.");
      }
      setFormOpen(false);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  const columns: DataTableColumn<AdminFaqDto>[] = [
    {
      id: "question",
      header: "پرسش",
      cell: (row) => (
        <div className="max-w-lg">
          <p className="font-medium">{row.question}</p>
          <p className="line-clamp-2 text-xs text-muted-foreground">{row.answer}</p>
        </div>
      ),
    },
    {
      id: "category",
      header: "دسته",
      cell: (row) => <Badge variant="secondary">{row.category}</Badge>,
    },
    {
      id: "order",
      header: "ترتیب",
      cell: (row) => <span className="tabular-nums">{formatNumber(row.displayOrder)}</span>,
      sortValue: (row) => row.displayOrder,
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
        title="مدیریت سؤالات متداول (FAQ)"
        description="ایجاد، ویرایش و اولویت‌بندی پرسش‌ها و پاسخ‌های متداول فروشگاه"
        crumbs={[{ label: "سؤالات متداول" }]}
        actions={
          <Can controller="AdminFaqs" action="Create">
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              افزودن سؤال
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        rows={data}
        getRowId={(r) => r.id}
        caption="فهرست سؤالات متداول"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.question, r.answer, r.category]}
        actions={(row) => (
          <div className="inline-flex items-center gap-1">
            <Can controller="AdminFaqs" action="Update">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => openEdit(row)}
              >
                <Pencil className="size-4" aria-hidden />
              </Button>
            </Can>
            <Can controller="AdminFaqs" action="Delete">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-destructive"
                onClick={() => setDeleteTarget(row)}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </Can>
          </div>
        )}
        empty={{
          icon: <CircleHelp className="size-5" aria-hidden />,
          title: "سؤالی ثبت نشده است",
          description: "پرسش‌های پرتکرار مشتریان را از این بخش اضافه کنید.",
        }}
      />

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
        title={editing ? "ویرایش سؤال متداول" : "افزودن سؤال متداول"}
        size="lg"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>پرسش *</Label>
              <Input
                value={form.question}
                onChange={(e) => setForm((s) => ({ ...s, question: e.target.value }))}
                maxLength={500}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>دسته‌بندی</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
                maxLength={100}
              />
            </div>
            <div className="space-y-1.5">
              <Label>ترتیب نمایش</Label>
              <Input
                type="number"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>پاسخ *</Label>
              <textarea
                rows={5}
                value={form.answer}
                onChange={(e) => setForm((s) => ({ ...s, answer: e.target.value }))}
                maxLength={4000}
                required
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال باشد
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              ذخیره
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف سؤال متداول"
        description={`سؤال «${deleteTarget?.question ?? ""}» حذف شود؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteFaq(deleteTarget.id);
          toast.success("سؤال متداول حذف شد.");
          setDeleteTarget(null);
          reload();
        }}
      />
    </div>
  );
}
