import { CheckCircle2, Loader2, MessageSquare, Star, XCircle } from "lucide-react";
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
import { useRemoteData } from "@/hooks/use-remote-data";
import { REVIEW_STATUS_META } from "@/lib/constants/ecommerce-labels";
import { listReviews, moderateReview } from "@/services/catalog.service";
import { ReviewStatus, type ReviewDto } from "@/types/ecommerce";

export function ReviewsPage() {
  const { errorText } = useApiError();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `reviews:${page}:${statusFilter}`,
    (signal) =>
      listReviews(
        {
          page,
          pageSize: 20,
          status:
            statusFilter !== "all" ? (Number(statusFilter) as ReviewStatus) : undefined,
        },
        signal,
      ),
  );

  const [target, setTarget] = useState<ReviewDto | null>(null);
  const [nextStatus, setNextStatus] = useState<ReviewStatus>(ReviewStatus.Approved);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function openModerate(review: ReviewDto, status: ReviewStatus) {
    setTarget(review);
    setNextStatus(status);
    setNote("");
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!target) return;
    setSaving(true);
    setFormError(null);
    try {
      await moderateReview(target.id, {
        status: nextStatus,
        moderationNote: note.trim() || null,
      });
      toast.success(
        nextStatus === ReviewStatus.Approved
          ? "دیدگاه تأیید و منتشر شد."
          : "دیدگاه رد شد.",
      );
      setTarget(null);
      reload();
    } catch (error) {
      setFormError(errorText(error));
    } finally {
      setSaving(false);
    }
  }

  const columns: DataTableColumn<ReviewDto>[] = [
    {
      id: "product",
      header: "محصول",
      cell: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{row.productName || row.productId}</p>
          <p className="text-xs text-muted-foreground">
            {row.authorDisplayName}
            {row.isVerifiedPurchase ? " (خریدار)" : ""}
          </p>
        </div>
      ),
    },
    {
      id: "rating",
      header: "امتیاز",
      cell: (row) => (
        <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
          <Star className="size-3.5 fill-warning text-warning" aria-hidden />
          {row.rating} / 5
        </span>
      ),
      sortValue: (row) => row.rating,
    },
    {
      id: "comment",
      header: "متن دیدگاه",
      cell: (row) => (
        <div className="max-w-md space-y-0.5 text-xs">
          {row.title ? <p className="font-semibold">{row.title}</p> : null}
          <p className="line-clamp-2 text-muted-foreground">{row.comment}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => {
        const meta = REVIEW_STATUS_META[row.status];
        return <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.status}</Badge>;
      },
    },
    {
      id: "date",
      header: "تاریخ",
      hideOnMobile: true,
      cell: (row) => <DateDisplay value={row.createdDate} className="text-xs" />,
      sortValue: (row) => row.createdDate,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="مدیریت دیدگاه‌های مشتریان"
        description="بررسی، تأیید یا رد دیدگاه‌های ثبت‌شده برای محصولات"
        crumbs={[{ label: "مدیریت دیدگاه‌ها" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست دیدگاه‌ها"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.productName, r.authorDisplayName, r.title, r.comment]}
        toolbar={
          <SearchableSelect<string>
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            options={[
              { value: "all", label: "همه وضعیت‌ها" },
              ...Object.entries(REVIEW_STATUS_META).map(([k, meta]) => ({
                value: k,
                label: meta.label,
              })),
            ]}
            className="w-44"
          />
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
          <Can controller="AdminReviews" action="Moderate">
            <div className="inline-flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-success hover:text-success"
                onClick={() => openModerate(row, ReviewStatus.Approved)}
              >
                <CheckCircle2 className="size-4" aria-hidden />
                تأیید
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => openModerate(row, ReviewStatus.Rejected)}
              >
                <XCircle className="size-4" aria-hidden />
                رد
              </Button>
            </div>
          </Can>
        )}
        empty={{
          icon: <MessageSquare className="size-5" aria-hidden />,
          title: "دیدگاهی ثبت نشده است",
          description: "هیچ دیدگاهی در این وضعیت یافت نشد.",
        }}
      />

      <FormDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!saving && !open) setTarget(null);
        }}
        title={nextStatus === ReviewStatus.Approved ? "تأیید دیدگاه" : "رد دیدگاه"}
        description={`دیدگاه ${target?.authorDisplayName ?? ""} درباره «${target?.productName ?? ""}»`}
      >
        {target ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <FormAlert message={formError} />
            <div className="rounded-lg border bg-muted/20 p-3 text-sm space-y-1">
              {target.title ? <p className="font-semibold">{target.title}</p> : null}
              <p>{target.comment}</p>
              {target.pros ? (
                <p className="text-xs text-success">نقاط قوت: {target.pros}</p>
              ) : null}
              {target.cons ? (
                <p className="text-xs text-destructive">نقاط ضعف: {target.cons}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rev-note">یادداشت بررسی (اختیاری)</Label>
              <textarea
                id="rev-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setTarget(null)}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                variant={nextStatus === ReviewStatus.Rejected ? "destructive" : "default"}
                disabled={saving}
              >
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {nextStatus === ReviewStatus.Approved ? "تأیید دیدگاه" : "رد دیدگاه"}
              </Button>
            </div>
          </form>
        ) : null}
      </FormDialog>
    </div>
  );
}
