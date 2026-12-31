import {
  Copy,
  Download,
  Eye,
  FileSearch,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EmptyState, ErrorState } from "@/components/shared/data-states";
import { DateDisplay } from "@/components/shared/date-display";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { LoadingState } from "@/components/shared/loading-state";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePermission } from "@/features/permissions/use-permission";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRemoteData } from "@/hooks/use-remote-data";
import { ApiError, ApiStatus } from "@/lib/api/errors";
import { useI18n } from "@/lib/i18n/i18n-context";
import { searchAuditLogs } from "@/services/audit-logs.service";
import type { AuditLogDto, AuditLogQuery } from "@/types/audit-logs";

const PAGE_SIZE = 20;

function formatJson(value?: string | null): string | null {
  if (!value) return null;
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv(rows: AuditLogDto[], successMessage: string) {
  const headers = [
    "occurredAtUtc",
    "eventType",
    "action",
    "userName",
    "ipAddress",
    "statusCode",
    "httpMethod",
    "path",
    "description",
  ] as const;

  const content = [
    headers.map(csvCell).join(","),
    ...rows.map((row) => headers.map((key) => csvCell(row[key])).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  toast.success(successMessage);
}

function eventBadgeVariant(eventType: string): "info" | "warning" | "secondary" {
  const normalized = eventType.toLowerCase();
  if (normalized === "security") return "warning";
  if (normalized === "activity") return "info";
  return "secondary";
}

function statusBadgeVariant(code?: number | null): "success" | "warning" | "destructive" | "secondary" {
  if (!code) return "secondary";
  if (code >= 200 && code < 300) return "success";
  if (code >= 400 && code < 500) return "warning";
  if (code >= 500) return "destructive";
  return "secondary";
}

function DetailItem({
  label,
  value,
  dir,
}: {
  label: string;
  value?: React.ReactNode;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div className="min-w-0 rounded-lg border bg-muted/30 p-3">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <div dir={dir} className="break-words text-sm font-medium">
        {value ?? "—"}
      </div>
    </div>
  );
}

function JsonBlock({ title, value }: { title: string; value?: string | null }) {
  const { t } = useI18n();
  const formatted = formatJson(value);
  if (!formatted) return null;

  async function copy() {
    if (!formatted) return;
    await navigator.clipboard.writeText(formatted);
    toast.success(t("auditLogs.details.copied"));
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <Button type="button" variant="ghost" size="xs" onClick={() => void copy()}>
          <Copy className="size-3.5" aria-hidden />
          {t("auditLogs.details.copyJson")}
        </Button>
      </div>
      <pre
        dir="ltr"
        className="max-h-56 overflow-auto rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed"
      >
        {formatted}
      </pre>
    </div>
  );
}

export function AuditLogsTable() {
  const { t, formatNumber } = useI18n();
  const canExport = usePermission("AuditLogs", "Export").allowed;

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput, 350);
  const [eventType, setEventType] = useState("all");
  const [userNameInput, setUserNameInput] = useState("");
  const userName = useDebouncedValue(userNameInput, 350);
  const [ipInput, setIpInput] = useState("");
  const ipAddress = useDebouncedValue(ipInput, 350);
  const [statusInput, setStatusInput] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);

  const query = useMemo<AuditLogQuery>(() => {
    const parsedStatus = statusInput.trim() ? Number(statusInput.trim()) : undefined;
    return {
      pageNumber: page,
      pageSize: PAGE_SIZE,
      search: search.trim() || undefined,
      eventType: eventType === "all" ? undefined : eventType,
      userName: userName.trim() || undefined,
      ipAddress: ipAddress.trim() || undefined,
      statusCode: parsedStatus && Number.isInteger(parsedStatus) ? parsedStatus : undefined,
      fromUtc: fromDate ? new Date(`${fromDate}T00:00:00Z`).toISOString() : undefined,
      toUtc: toDate ? new Date(`${toDate}T23:59:59Z`).toISOString() : undefined,
    };
  }, [page, search, eventType, userName, ipAddress, statusInput, fromDate, toDate]);

  const { data, loading, failed, error, reload } = useRemoteData(
    JSON.stringify(query),
    (signal) => searchAuditLogs(query, signal),
  );

  const isForbidden = error instanceof ApiError && error.status === ApiStatus.Forbidden;
  const rows = data?.items ?? [];
  const total = data?.totalCount ?? 0;

  function clearFilters() {
    setSearchInput("");
    setEventType("all");
    setUserNameInput("");
    setIpInput("");
    setStatusInput("");
    setFromDate("");
    setToDate("");
    setPage(1);
  }

  if (isForbidden) {
    return (
      <EmptyState
        icon={<ShieldAlert className="size-5 text-destructive" aria-hidden />}
        title={t("common.forbiddenTitle")}
        description={t("common.forbiddenDescription")}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {/* Filter bar */}
        <div className="grid gap-3 border-b p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <SearchInput
            value={searchInput}
            onChange={(val) => {
              setSearchInput(val);
              setPage(1);
            }}
            placeholder={t("auditLogs.filters.searchPlaceholder")}
            className="sm:col-span-2"
          />

          <Select
            value={eventType}
            onValueChange={(val) => {
              setEventType(val);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("auditLogs.filters.allEventTypes")}</SelectItem>
              <SelectItem value="Activity">Activity</SelectItem>
              <SelectItem value="Security">Security</SelectItem>
              <SelectItem value="Request">Request</SelectItem>
            </SelectContent>
          </Select>

          <Input
            value={userNameInput}
            onChange={(e) => {
              setUserNameInput(e.target.value);
              setPage(1);
            }}
            dir="ltr"
            placeholder={t("auditLogs.filters.userName")}
          />

          <Input
            value={ipInput}
            onChange={(e) => {
              setIpInput(e.target.value);
              setPage(1);
            }}
            dir="ltr"
            placeholder={t("auditLogs.filters.ipAddress")}
          />

          <Input
            value={statusInput}
            onChange={(e) => {
              setStatusInput(e.target.value.replace(/\D/g, "").slice(0, 3));
              setPage(1);
            }}
            dir="ltr"
            inputMode="numeric"
            placeholder={t("auditLogs.filters.statusCode")}
          />

          <DateTimePicker
            mode="date"
            value={fromDate}
            onChange={(val) => {
              setFromDate(val);
              setPage(1);
            }}
            placeholder={t("auditLogs.filters.fromDate")}
          />

          <DateTimePicker
            mode="date"
            value={toDate}
            onChange={(val) => {
              setToDate(val);
              setPage(1);
            }}
            placeholder={t("auditLogs.filters.toDate")}
          />

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-4 xl:justify-end">
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              <RotateCcw className="size-3.5" aria-hidden />
              {t("common.clearFilters")}
            </Button>
            {canExport && rows.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => exportCsv(rows, t("auditLogs.exported"))}
              >
                <Download className="size-3.5" aria-hidden />
                {t("auditLogs.exportCsv")}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Table body */}
        {loading && !data ? (
          <LoadingState rows={8} />
        ) : failed ? (
          <div className="p-4">
            <ErrorState
              title={t("common.loadFailed")}
              description={t("common.loadFailedDescription")}
              onRetry={reload}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<FileSearch className="size-5" aria-hidden />}
              title={t("auditLogs.empty.title")}
              description={t("auditLogs.empty.description")}
            />
          </div>
        ) : (
          <div className={loading ? "opacity-60 transition-opacity" : undefined}>
            <Table aria-label={t("auditLogs.title")}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("auditLogs.columns.occurredAt")}</TableHead>
                  <TableHead>{t("auditLogs.columns.eventType")}</TableHead>
                  <TableHead>{t("auditLogs.columns.action")}</TableHead>
                  <TableHead className="hidden md:table-cell">{t("auditLogs.columns.userName")}</TableHead>
                  <TableHead className="hidden lg:table-cell">{t("auditLogs.columns.methodPath")}</TableHead>
                  <TableHead>{t("auditLogs.columns.statusCode")}</TableHead>
                  <TableHead className="hidden xl:table-cell">{t("auditLogs.columns.ipAddress")}</TableHead>
                  <TableHead className="w-16 text-end">{t("auditLogs.columns.details")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      <DateDisplay value={row.occurredAtUtc} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={eventBadgeVariant(row.eventType)}>{row.eventType}</Badge>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs font-medium" dir="ltr">
                        {row.action}
                      </p>
                      {row.description ? (
                        <p className="max-w-xs truncate text-xs text-muted-foreground">
                          {row.description}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell dir="ltr" className="hidden text-start text-xs md:table-cell">
                      {row.userName ?? "—"}
                    </TableCell>
                    <TableCell dir="ltr" className="hidden text-start font-mono text-xs lg:table-cell">
                      {row.httpMethod || row.path ? (
                        <span className="max-w-xs truncate block">
                          {row.httpMethod ?? ""} {row.path ?? ""}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {row.statusCode ? (
                        <Badge variant={statusBadgeVariant(row.statusCode)}>
                          {formatNumber(row.statusCode, { useGrouping: false })}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell dir="ltr" className="hidden font-mono text-xs xl:table-cell">
                      {row.ipAddress ?? "—"}
                    </TableCell>
                    <TableCell className="text-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("common.view")}
                        onClick={() => setSelectedLog(row)}
                      >
                        <Eye className="size-4" aria-hidden />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {total > 0 ? (
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            disabled={loading}
            onPageChange={setPage}
          />
        ) : null}
      </div>

      {/* Details modal */}
      <Dialog
        open={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLog(null);
        }}
      >
        <DialogContent size="xl" className="max-h-[88dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("auditLogs.details.title")}</DialogTitle>
            <DialogDescription>{t("auditLogs.details.description")}</DialogDescription>
          </DialogHeader>

          {selectedLog ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailItem
                  label={t("auditLogs.details.occurredAt")}
                  value={<DateDisplay value={selectedLog.occurredAtUtc} />}
                />
                <DetailItem
                  label={t("auditLogs.details.eventType")}
                  value={selectedLog.eventType}
                />
                <DetailItem
                  label={t("auditLogs.details.action")}
                  value={selectedLog.action}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.userName")}
                  value={selectedLog.userName}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.ipAddress")}
                  value={selectedLog.ipAddress}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.statusCode")}
                  value={
                    selectedLog.statusCode
                      ? formatNumber(selectedLog.statusCode, { useGrouping: false })
                      : "—"
                  }
                />
                <DetailItem
                  label={t("auditLogs.details.httpMethod")}
                  value={selectedLog.httpMethod}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.path")}
                  value={selectedLog.path}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.durationMs")}
                  value={
                    selectedLog.durationMs != null
                      ? `${formatNumber(selectedLog.durationMs)} ms`
                      : "—"
                  }
                />
                <DetailItem
                  label={t("auditLogs.details.entityName")}
                  value={selectedLog.entityName}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.entityId")}
                  value={selectedLog.entityId}
                  dir="ltr"
                />
                <DetailItem
                  label={t("auditLogs.details.correlationId")}
                  value={selectedLog.correlationId}
                  dir="ltr"
                />
              </div>

              {selectedLog.description ? (
                <DetailItem
                  label={t("auditLogs.details.descriptionField")}
                  value={selectedLog.description}
                />
              ) : null}

              {selectedLog.userAgent ? (
                <DetailItem
                  label={t("auditLogs.details.userAgent")}
                  value={selectedLog.userAgent}
                  dir="ltr"
                />
              ) : null}

              <JsonBlock
                title={t("auditLogs.details.oldValues")}
                value={selectedLog.oldValuesJson}
              />
              <JsonBlock
                title={t("auditLogs.details.newValues")}
                value={selectedLog.newValuesJson}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
