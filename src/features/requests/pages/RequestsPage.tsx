import { Loader2, MessagesSquare, Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Can } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import {
  REQUEST_STATUS_META,
  REQUEST_TYPE_LABELS,
} from "@/lib/constants/ecommerce-labels";
import { listCustomerRequests, updateCustomerRequest } from "@/services/content.service";
import {
  CustomerRequestStatus,
  CustomerRequestType,
  type AdminRequestDto,
} from "@/types/ecommerce";

export function RequestsPage() {
  const { errorText } = useApiError();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `requests:${page}:${debouncedSearch}:${typeFilter}:${statusFilter}`,
    (signal) =>
      listCustomerRequests(
        {
          page,
          pageSize: 20,
          search: debouncedSearch || undefined,
          type:
            typeFilter !== "all" ? (Number(typeFilter) as CustomerRequestType) : undefined,
          status:
            statusFilter !== "all"
              ? (Number(statusFilter) as CustomerRequestStatus)
              : undefined,
        },
        signal,
      ),
  );

  const [editing, setEditing] = useState<AdminRequestDto | null>(null);
  const [nextStatus, setNextStatus] = useState<CustomerRequestStatus>(
    CustomerRequestStatus.InProgress,
  );
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openEdit(row: AdminRequestDto) {
    setEditing(row);
    setNextStatus(row.status);
    setAdminNote(row.adminNote ?? "");
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await updateCustomerRequest(editing.id, {
        status: nextStatus,
        adminNote: adminNote.trim() || null,
      });
      toast.success("وضعیت درخواست بروزرسانی شد.");
      setEditing(null);
      reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  const columns: DataTableColumn<AdminRequestDto>[] = [
    {
      id: "customer",
      header: "متقاضی",
      cell: (row) => (
        <div>
          <p className="font-medium">{row.fullName}</p>
          <p className="font-mono text-xs text-muted-foreground" dir="ltr">
            {row.mobileNumber}
          </p>
        </div>
      ),
    },
    {
      id: "type",
      header: "نوع درخواست",
      cell: (row) => (
        <Badge variant="secondary">{REQUEST_TYPE_LABELS[row.type] ?? row.type}</Badge>
      ),
    },
    {
      id: "message",
      header: "موضوع و پیام",
      cell: (row) => (
        <div className="max-w-md text-xs">
          {row.subject ? <p className="font-semibold">{row.subject}</p> : null}
          <p className="line-clamp-2 text-muted-foreground">{row.message}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => {
        const meta = REQUEST_STATUS_META[row.status];
        return <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.status}</Badge>;
      },
    },
    {
      id: "date",
      header: "تاریخ ثبت",
      hideOnMobile: true,
      cell: (row) => <DateDisplay value={row.createdDate} className="text-xs" />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="درخواست‌های مشاوره و استعلام"
        description="پیگیری درخواست‌های مشاوره تخصصی و استعلام قیمت مشتریان"
        crumbs={[{ label: "درخواست‌ها و مشاوره" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست درخواست‌های مشاوره"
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
          <>
            <SearchableSelect<string>
              value={typeFilter}
              onChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه انواع" },
                ...Object.entries(REQUEST_TYPE_LABELS).map(([k, label]) => ({
                  value: k,
                  label,
                })),
              ]}
              className="w-44"
            />
            <SearchableSelect<string>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه وضعیت‌ها" },
                ...Object.entries(REQUEST_STATUS_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                })),
              ]}
              className="w-40"
            />
          </>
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
          <Can controller="AdminCustomerRequests" action="Update">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openEdit(row)}
            >
              <Pencil className="size-4" aria-hidden />
              پیگیری
            </Button>
          </Can>
        )}
        empty={{
          icon: <MessagesSquare className="size-5" aria-hidden />,
          title: "درخواستی یافت نشد",
          description: "درخواست مشاوره‌ای با این فیلتر یافت نشد.",
        }}
      />

      <FormDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!saving && !open) setEditing(null);
        }}
        title={`پیگیری درخواست ${editing?.fullName ?? ""}`}
      >
        {editing ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <FormAlert message={error} />
            <div className="rounded-lg border bg-muted/20 p-3 text-xs space-y-1">
              <p className="font-semibold">
                {editing.fullName} — <span dir="ltr">{editing.mobileNumber}</span>
              </p>
              {editing.subject ? <p>موضوع: {editing.subject}</p> : null}
              <p className="whitespace-pre-wrap text-muted-foreground">{editing.message}</p>
            </div>
            <div className="space-y-1.5">
              <Label>وضعیت پیگیری</Label>
              <SearchableSelect<number>
                value={nextStatus}
                onChange={(v) => setNextStatus(v as CustomerRequestStatus)}
                options={Object.entries(REQUEST_STATUS_META).map(([k, m]) => ({
                  value: Number(k),
                  label: m.label,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="req-note">یادداشت کارشناس</Label>
              <textarea
                id="req-note"
                rows={4}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                maxLength={4000}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                انصراف
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                ثبت تغییرات
              </Button>
            </div>
          </form>
        ) : null}
      </FormDialog>
    </div>
  );
}
