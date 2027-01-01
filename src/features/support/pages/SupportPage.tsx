import { Eye, Headset, Loader2, Send } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { DateDisplay } from "@/components/shared/date-display";
import { FormDialog } from "@/components/shared/form-dialog";
import { SearchableSelect } from "@/components/shared/searchable-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Can, usePermission } from "@/features/permissions/use-permission";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import {
  TICKET_PRIORITY_META,
  TICKET_STATUS_META,
} from "@/lib/constants/ecommerce-labels";
import { cn } from "@/lib/utils";
import {
  getTicketDetails,
  listTickets,
  replyToTicket,
  updateTicketStatus,
} from "@/services/commerce.service";
import {
  TicketPriority,
  TicketStatus,
  type TicketDetailsDto,
  type TicketDto,
} from "@/types/ecommerce";

export function SupportPage() {
  const { allowed: canViewTicket } = usePermission("AdminSupport", "GetTicket");

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");

  const { data, loading, failed, reload } = useRemoteData(
    `tickets:${page}:${statusFilter}:${priorityFilter}`,
    (signal) =>
      listTickets(
        {
          page,
          pageSize: 20,
          status:
            statusFilter !== "all" ? (Number(statusFilter) as TicketStatus) : undefined,
          priority:
            priorityFilter !== "all"
              ? (Number(priorityFilter) as TicketPriority)
              : undefined,
        },
        signal,
      ),
  );

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const columns: DataTableColumn<TicketDto>[] = [
    {
      id: "ticket",
      header: "شماره / موضوع",
      cell: (row) => (
        <div>
          <span className="font-mono text-xs text-muted-foreground" dir="ltr">
            #{row.ticketNumber}
          </span>
          <p className="font-medium">{row.subject}</p>
        </div>
      ),
    },
    {
      id: "department",
      header: "دپارتمان",
      hideOnMobile: true,
      cell: (row) => row.department,
    },
    {
      id: "priority",
      header: "اولویت",
      cell: (row) => {
        const meta = TICKET_PRIORITY_META[row.priority];
        return <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.priority}</Badge>;
      },
    },
    {
      id: "status",
      header: "وضعیت",
      cell: (row) => {
        const meta = TICKET_STATUS_META[row.status];
        return <Badge variant={meta?.tone ?? "outline"}>{meta?.label ?? row.status}</Badge>;
      },
    },
    {
      id: "lastMsg",
      header: "آخرین پیام",
      hideOnMobile: true,
      cell: (row) => (
        <DateDisplay value={row.lastMessageAtUtc} mode="relative" className="text-xs" />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="تیکت‌های پشتیبانی مشتریان"
        description="مشاهده گفتگوهای پشتیبانی، ارسال پاسخ کارشناس و تغییر وضعیت تیکت‌ها"
        crumbs={[{ label: "تیکت‌های پشتیبانی" }]}
      />

      <DataTable
        columns={columns}
        rows={data?.items}
        getRowId={(r) => r.id}
        caption="فهرست تیکت‌های پشتیبانی"
        loading={loading}
        failed={failed}
        onRetry={reload}
        searchText={(r) => [r.ticketNumber, r.subject, r.department]}
        toolbar={
          <>
            <SearchableSelect<string>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه وضعیت‌ها" },
                ...Object.entries(TICKET_STATUS_META).map(([k, m]) => ({
                  value: k,
                  label: m.label,
                })),
              ]}
              className="w-44"
            />
            <SearchableSelect<string>
              value={priorityFilter}
              onChange={(v) => {
                setPriorityFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "همه اولویت‌ها" },
                ...Object.entries(TICKET_PRIORITY_META).map(([k, m]) => ({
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
        actions={
          canViewTicket
            ? (row) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedTicketId(row.id)}
                >
                  <Eye className="size-4 text-primary" aria-hidden />
                  مشاهده و پاسخ
                </Button>
              )
            : undefined
        }
        empty={{
          icon: <Headset className="size-5" aria-hidden />,
          title: "تیکتی ثبت نشده است",
          description: "هیچ تیکت پشتیبانی در این وضعیت وجود ندارد.",
        }}
      />

      <FormDialog
        open={selectedTicketId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedTicketId(null);
        }}
        title="جزئیات تیکت و گفتگو"
        size="xl"
      >
        {selectedTicketId ? (
          <TicketDetailsBody
            key={selectedTicketId}
            ticketId={selectedTicketId}
            onUpdated={reload}
          />
        ) : null}
      </FormDialog>
    </div>
  );
}

function TicketDetailsBody({
  ticketId,
  onUpdated,
}: {
  ticketId: string;
  onUpdated: () => void;
}) {
  const { notifyError } = useApiError();
  const [detail, setDetail] = useState<TicketDetailsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await getTicketDetails(ticketId);
      setDetail(res);
    } catch (err) {
      notifyError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    getTicketDetails(ticketId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setDetail(res);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        notifyError(err);
        setLoading(false);
      });
    return () => controller.abort();
  }, [ticketId, notifyError]);

  async function handleReply(event: FormEvent) {
    event.preventDefault();
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await replyToTicket(ticketId, replyText.trim(), attachmentUrl.trim() || null);
      toast.success("پاسخ شما ثبت شد.");
      setReplyText("");
      setAttachmentUrl("");
      await load();
      onUpdated();
    } catch (err) {
      notifyError(err);
    } finally {
      setSending(false);
    }
  }

  async function handleStatusChange(nextStatus: TicketStatus) {
    setStatusUpdating(true);
    try {
      await updateTicketStatus(ticketId, nextStatus);
      toast.success("وضعیت تیکت تغییر کرد.");
      await load();
      onUpdated();
    } catch (err) {
      notifyError(err);
    } finally {
      setStatusUpdating(false);
    }
  }

  if (loading || !detail) {
    return (
      <div className="space-y-3 py-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const pMeta = TICKET_PRIORITY_META[detail.priority];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground" dir="ltr">
              #{detail.ticketNumber}
            </span>
            <Badge variant={pMeta?.tone ?? "outline"}>{pMeta?.label}</Badge>
          </div>
          <h3 className="mt-1 font-semibold">{detail.subject}</h3>
        </div>

        <Can controller="AdminSupport" action="UpdateStatus">
          <div className="w-44">
            <SearchableSelect<number>
              value={detail.status}
              disabled={statusUpdating}
              onChange={(v) => void handleStatusChange(v as TicketStatus)}
              options={Object.entries(TICKET_STATUS_META).map(([k, m]) => ({
                value: Number(k),
                label: m.label,
              }))}
            />
          </div>
        </Can>
      </div>

      <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-xl border p-3">
        {detail.messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted-foreground">پیامی ثبت نشده است.</p>
        ) : (
          detail.messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "max-w-[85%] rounded-xl border p-3 text-sm",
                msg.isFromStaff
                  ? "ms-auto border-primary/30 bg-primary/10"
                  : "me-auto bg-muted/40",
              )}
            >
              <div className="mb-1 flex items-center justify-between gap-4 text-[11px] text-muted-foreground">
                <span className="font-semibold">
                  {msg.isFromStaff ? "کارشناس پشتیبانی" : "مشتری"}
                </span>
                <DateDisplay value={msg.createdDate} />
              </div>
              <p className="whitespace-pre-wrap leading-6">{msg.message}</p>
              {msg.attachmentUrl ? (
                <a
                  href={msg.attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  dir="ltr"
                  className="mt-1.5 inline-block text-xs text-primary underline"
                >
                  فایل پیوست
                </a>
              ) : null}
            </div>
          ))
        )}
      </div>

      <Can controller="AdminSupport" action="Reply">
        <form onSubmit={(e) => void handleReply(e)} className="space-y-3 border-t pt-3">
          <div className="space-y-1.5">
            <Label htmlFor="tk-reply">ارسال پاسخ پشتیبانی *</Label>
            <textarea
              id="tk-reply"
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              maxLength={4000}
              required
              placeholder="پاسخ خود را بنویسید…"
              className="w-full rounded-lg border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              dir="ltr"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              placeholder="لینک پیوست (اختیاری)"
              className="flex-1 text-xs"
            />
            <Button type="submit" disabled={sending || !replyText.trim()}>
              {sending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              ارسال پاسخ
            </Button>
          </div>
        </form>
      </Can>
    </div>
  );
}
