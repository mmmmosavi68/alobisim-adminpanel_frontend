import { ListChecks, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ATTRIBUTE_DATA_TYPE_LABELS } from "@/lib/constants/ecommerce-labels";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  createAttribute,
  deleteAttribute,
  getAttributeById,
  listAttributes,
  updateAttribute,
} from "@/services/catalog.service";
import {
  AttributeDataType,
  type CreateProductAttributeDto,
  type ProductAttributeDto,
  type ProductAttributeValueDto,
} from "@/types/ecommerce";

const INITIAL_FORM: CreateProductAttributeDto = {
  name: "",
  code: "",
  dataType: AttributeDataType.Text,
  unit: "",
  description: "",
  isFilterable: false,
  isComparable: true,
  isRequired: false,
  displayOrder: 0,
  isActive: true,
  allowedValues: [],
};

export function SpecificationsPage() {
  const { formatNumber } = useI18n();
  const { errorText, notifyError } = useApiError();

  const { data, loading, failed, reload } = useRemoteData(
    "specifications-attributes",
    listAttributes,
  );

  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductAttributeDto | null>(null);
  const [form, setForm] = useState<CreateProductAttributeDto>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductAttributeDto | null>(null);

  const filteredRows = (data ?? []).filter(
    (item) => typeFilter === "all" || String(item.dataType) === typeFilter,
  );

  function openCreate() {
    setEditing(null);
    setForm({ ...INITIAL_FORM, allowedValues: [] });
    setFormError(null);
    setFormOpen(true);
  }

  async function openEdit(row: ProductAttributeDto) {
    setFormError(null);
    try {
      const detail = await getAttributeById(row.id);
      setEditing(detail);
      setForm({
        name: detail.name,
        code: detail.code,
        dataType: detail.dataType,
        unit: detail.unit ?? "",
        description: detail.description ?? "",
        isFilterable: detail.isFilterable,
        isComparable: detail.isComparable,
        isRequired: detail.isRequired,
        displayOrder: detail.displayOrder,
        isActive: detail.isActive,
        allowedValues: detail.allowedValues ?? [],
      });
      setFormOpen(true);
    } catch (error) {
      notifyError(error);
    }
  }

  function addAllowedValue() {
    setForm((s) => ({
      ...s,
      allowedValues: [
        ...(s.allowedValues ?? []),
        { value: "", displayText: "", displayOrder: (s.allowedValues?.length ?? 0) + 1 },
      ],
    }));
  }

  function updateAllowedValue(index: number, patch: Partial<ProductAttributeValueDto>) {
    setForm((s) => ({
      ...s,
      allowedValues: (s.allowedValues ?? []).map((item, idx) =>
        idx === index ? { ...item, ...patch } : item,
      ),
    }));
  }

  function removeAllowedValue(index: number) {
    setForm((s) => ({
      ...s,
      allowedValues: (s.allowedValues ?? []).filter((_, idx) => idx !== index),
    }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      setFormError("نام و کد ویژگی الزامی است.");
      return;
    }
    const isChoice =
      form.dataType === AttributeDataType.Select ||
      form.dataType === AttributeDataType.MultiSelect;

    const cleanedValues = isChoice
      ? (form.allowedValues ?? [])
          .filter((v) => v.value.trim())
          .map((v, index) => ({
            id: v.id ?? null,
            value: v.value.trim(),
            displayText: v.displayText?.trim() || v.value.trim(),
            displayOrder: Number(v.displayOrder) || index + 1,
          }))
      : null;

    setSaving(true);
    setFormError(null);
    try {
      const payload: CreateProductAttributeDto = {
        ...form,
        name: form.name.trim(),
        code: form.code.trim(),
        unit: form.unit?.trim() || null,
        description: form.description?.trim() || null,
        allowedValues: cleanedValues,
      };
      if (editing) {
        await updateAttribute(editing.id, payload);
        toast.success("ویژگی فنی با موفقیت ویرایش شد.");
      } else {
        await createAttribute(payload);
        toast.success("ویژگی فنی جدید ایجاد شد.");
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
    await deleteAttribute(deleteTarget.id);
    toast.success("ویژگی فنی حذف شد.");
    setDeleteTarget(null);
    reload();
  }

  const columns: DataTableColumn<ProductAttributeDto>[] = [
    {
      id: "name",
      header: "عنوان ویژگی",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {row.code}
          </p>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      id: "dataType",
      header: "نوع داده",
      cell: (row) => (
        <Badge variant="secondary">{ATTRIBUTE_DATA_TYPE_LABELS[row.dataType] ?? row.dataType}</Badge>
      ),
    },
    {
      id: "unit",
      header: "واحد",
      hideOnMobile: true,
      cell: (row) => row.unit || <span className="text-muted-foreground">—</span>,
    },
    {
      id: "flags",
      header: "قابلیت‌ها",
      hideOnMobile: true,
      cell: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.isFilterable ? <Badge variant="info">فیلترپذیر</Badge> : null}
          {row.isComparable ? <Badge variant="outline">مقایسه‌پذیر</Badge> : null}
          {row.isRequired ? <Badge variant="warning">اجباری</Badge> : null}
        </div>
      ),
    },
    {
      id: "values",
      header: "مقادیر مجاز",
      hideOnMobile: true,
      cell: (row) => (
        <span className="tabular-nums text-xs text-muted-foreground">
          {row.allowedValues.length > 0 ? `${formatNumber(row.allowedValues.length)} گزینه` : "آزاد"}
        </span>
      ),
    },
    {
      id: "isActive",
      header: "وضعیت",
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
  ];

  const needsChoices =
    form.dataType === AttributeDataType.Select ||
    form.dataType === AttributeDataType.MultiSelect;

  return (
    <div className="space-y-4">
      <PageHeader
        title="ویژگی‌ها و مشخصات فنی"
        description="تعریف مشخصات فنی تجهیزات (فرکانس، توان خروجی، استاندارد IP و…) و مقادیر قابل انتخاب آن‌ها"
        crumbs={[{ label: "ویژگی‌ها و مشخصات فنی" }]}
        actions={
          <Can controller="AdminSpecifications" action="CreateAttribute">
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden />
              افزودن ویژگی
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        rows={filteredRows}
        getRowId={(r) => r.id}
        caption="فهرست ویژگی‌های فنی"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.name, r.code, r.unit]}
        toolbar={
          <SearchableSelect<string>
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: "all", label: "همه انواع داده" },
              ...Object.entries(ATTRIBUTE_DATA_TYPE_LABELS).map(([k, label]) => ({
                value: k,
                label,
              })),
            ]}
            className="w-44"
          />
        }
        actions={(row) => (
          <div className="inline-flex items-center gap-1">
            <Can controller="AdminSpecifications" action="UpdateAttribute">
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
            <Can controller="AdminSpecifications" action="DeleteAttribute">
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
          icon: <ListChecks className="size-5" aria-hidden />,
          title: "ویژگی فنی ثبت نشده است",
          description: "برای دسته‌بندی و مقایسه محصولات، ویژگی‌های فنی تعریف کنید.",
        }}
      />

      <FormDialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) setFormOpen(open);
        }}
        title={editing ? `ویرایش ویژگی «${editing.name}»` : "ایجاد ویژگی فنی جدید"}
        size="lg"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FormAlert message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="attr-name">
                نام ویژگی <span className="text-destructive">*</span>
              </Label>
              <Input
                id="attr-name"
                value={form.name}
                onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                maxLength={150}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="attr-code">
                کد یکتا <span className="text-destructive">*</span>
              </Label>
              <Input
                id="attr-code"
                dir="ltr"
                value={form.code}
                onChange={(e) => setForm((s) => ({ ...s, code: e.target.value }))}
                maxLength={100}
                placeholder="e.g. frequency_band"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>نوع داده</Label>
              <SearchableSelect<string>
                value={String(form.dataType)}
                onChange={(v) =>
                  setForm((s) => ({ ...s, dataType: Number(v) as AttributeDataType }))
                }
                options={Object.entries(ATTRIBUTE_DATA_TYPE_LABELS).map(([k, label]) => ({
                  value: k,
                  label,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="attr-unit">واحد اندازه‌گیری</Label>
              <Input
                id="attr-unit"
                value={form.unit ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, unit: e.target.value }))}
                placeholder="وات، مگاهرتز، گرم..."
                maxLength={50}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="attr-order">ترتیب نمایش</Label>
              <Input
                id="attr-order"
                type="number"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm((s) => ({ ...s, displayOrder: Number(e.target.value) || 0 }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="attr-desc">توضیحات</Label>
              <Input
                id="attr-desc"
                value={form.description ?? ""}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                maxLength={500}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-lg border bg-muted/20 p-3 text-sm">
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isFilterable}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isFilterable: Boolean(v) }))}
              />
              قابل فیلتر در فروشگاه
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isComparable}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isComparable: Boolean(v) }))}
              />
              نمایش در مقایسه محصولات
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isRequired}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isRequired: Boolean(v) }))}
              />
              اجباری
            </label>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={form.isActive}
                onCheckedChange={(v) => setForm((s) => ({ ...s, isActive: Boolean(v) }))}
              />
              فعال
            </label>
          </div>

          {needsChoices ? (
            <div className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <Label>مقادیر مجاز برای انتخاب</Label>
                <Button type="button" variant="outline" size="sm" onClick={addAllowedValue}>
                  <Plus className="size-3.5" aria-hidden />
                  افزودن گزینه
                </Button>
              </div>
              {(form.allowedValues ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  هنوز گزینه‌ای اضافه نشده است.
                </p>
              ) : (
                <div className="space-y-2">
                  {(form.allowedValues ?? []).map((val, index) => (
                    <div key={index} className="grid grid-cols-12 items-center gap-2">
                      <Input
                        className="col-span-4"
                        dir="ltr"
                        placeholder="مقدار فنی (UHF)"
                        value={val.value}
                        onChange={(e) => updateAllowedValue(index, { value: e.target.value })}
                      />
                      <Input
                        className="col-span-5"
                        placeholder="متن نمایشی فارسی"
                        value={val.displayText ?? ""}
                        onChange={(e) =>
                          updateAllowedValue(index, { displayText: e.target.value })
                        }
                      />
                      <Input
                        className="col-span-2"
                        type="number"
                        placeholder="ترتیب"
                        value={val.displayOrder}
                        onChange={(e) =>
                          updateAllowedValue(index, {
                            displayOrder: Number(e.target.value) || 0,
                          })
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="col-span-1 text-destructive"
                        onClick={() => removeAllowedValue(index)}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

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
              {editing ? "ذخیره تغییرات" : "ایجاد ویژگی"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف ویژگی فنی"
        description={`آیا از حذف ویژگی «${deleteTarget?.name ?? ""}» اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={handleDelete}
      />
    </div>
  );
}
