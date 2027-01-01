import { Mail, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Can } from "@/features/permissions/use-permission";
import { useRemoteData } from "@/hooks/use-remote-data";
import {
  deleteNewsletterSubscriber,
  listNewsletterSubscribers,
} from "@/services/content.service";
import type { SubscriberDto } from "@/types/ecommerce";

export function NewsletterPage() {
  const [page, setPage] = useState(1);
  const { data, loading, failed, reload } = useRemoteData(
    `newsletter:${page}`,
    (signal) => listNewsletterSubscribers({ page, pageSize: 50 }, signal),
  );
  const [deleteTarget, setDeleteTarget] = useState<SubscriberDto | null>(null);

  const columns: DataTableColumn<SubscriberDto>[] = [
    {
      id: "email",
      header: "ایمیل مشترک",
      cell: (row) => (
        <span dir="ltr" className="font-mono text-sm">
          {row.email}
        </span>
      ),
    },
    {
      id: "status",
      header: "وضعیت اشتراک",
      cell: (row) => <StatusBadge active={row.isActive} />,
    },
    {
      id: "createdDate",
      header: "تاریخ عضویت",
      cell: (row) => <DateDisplay value={row.createdDate} className="text-xs" />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="اعضای خبرنامه"
        description="مدیریت مشترکین ایمیلی خبرنامه فروشگاه"
        crumbs={[{ label: "خبرنامه" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست مشترکین خبرنامه"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.email]}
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
          <Can controller="AdminNewsletter" action="Delete">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-destructive"
              onClick={() => setDeleteTarget(row)}
              title="حذف مشترک"
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </Can>
        )}
        empty={{
          icon: <Mail className="size-5" aria-hidden />,
          title: "مشترکی ثبت نشده است",
          description: "هنوز ایمیلی در خبرنامه ثبت نشده است.",
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="حذف مشترک خبرنامه"
        description={`آیا از حذف ایمیل «${deleteTarget?.email ?? ""}» از خبرنامه اطمینان دارید؟`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteNewsletterSubscriber(deleteTarget.id);
          toast.success("مشترک حذف شد.");
          setDeleteTarget(null);
          reload();
        }}
      />
    </div>
  );
}
