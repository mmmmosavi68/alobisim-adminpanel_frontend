import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState } from "./data-states";
import { LoadingState } from "./loading-state";
import { Pagination } from "./pagination";
import { SearchInput } from "./search-input";

export type DataTableColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: "start" | "center" | "end";
  className?: string;
  hideOnMobile?: boolean;
};

export type DataTableEmpty = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
};

export type ServerPagination = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

type DataTableProps<T> = {
  columns: ReadonlyArray<DataTableColumn<T>>;
  rows: ReadonlyArray<T> | undefined;
  getRowId: (row: T) => string | number;
  caption: string;
  loading?: boolean;
  failed?: boolean;
  errorTitle?: string;
  errorDescription?: string;
  onRetry?: () => void;
  empty: DataTableEmpty;
  actions?: (row: T) => ReactNode;
  searchText?: (row: T) => Array<string | number | null | undefined>;
  serverSearch?: { value: string; onChange: (value: string) => void };
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  pageSize?: number;
  serverPagination?: ServerPagination;
  rowClassName?: (row: T) => string | undefined;
  className?: string;
};

const ALIGN = { start: "text-start", center: "text-center", end: "text-end" } as const;

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  caption,
  loading = false,
  failed = false,
  errorTitle,
  errorDescription,
  onRetry,
  empty,
  actions,
  searchText,
  serverSearch,
  searchPlaceholder,
  toolbar,
  pageSize = 10,
  serverPagination,
  rowClassName,
  className,
}: DataTableProps<T>) {
  const { t, locale } = useI18n();
  const [clientSearch, setClientSearch] = useState("");
  const [sort, setSort] = useState<{ id: string; dir: "asc" | "desc" } | null>(null);
  const [clientPage, setClientPage] = useState(1);

  const query = serverSearch ? serverSearch.value : clientSearch;

  const processed = useMemo(() => {
    let list = [...(rows ?? [])];
    if (!serverSearch && searchText && clientSearch.trim()) {
      list = list.filter((row) => matchesSearch(clientSearch, ...searchText(row)));
    }
    const column = sort ? columns.find((c) => c.id === sort.id) : undefined;
    if (sort && column?.sortValue) {
      const collator = new Intl.Collator(locale, { numeric: true });
      const get = column.sortValue;
      const factor = sort.dir === "asc" ? 1 : -1;
      list.sort((a, b) => {
        const x = get(a) ?? "";
        const y = get(b) ?? "";
        return typeof x === "number" && typeof y === "number"
          ? (x - y) * factor
          : collator.compare(String(x), String(y)) * factor;
      });
    }
    return list;
  }, [rows, serverSearch, searchText, clientSearch, sort, columns, locale]);

  const total = serverPagination ? serverPagination.total : processed.length;
  const size = serverPagination ? serverPagination.pageSize : pageSize;
  const lastPage = Math.max(1, Math.ceil(total / size));
  const page = serverPagination ? serverPagination.page : Math.min(clientPage, lastPage);
  const visible = serverPagination ? processed : processed.slice((page - 1) * size, page * size);
  const showPagination = total > size || (serverPagination !== undefined && total > 0);
  const hasToolbar = Boolean(searchText || serverSearch || toolbar);

  function toggleSort(id: string) {
    setSort((current) =>
      current?.id !== id ? { id, dir: "asc" } : current.dir === "asc" ? { id, dir: "desc" } : null,
    );
    setClientPage(1);
  }

  function renderBody(): ReactNode {
    if (loading && !rows) return <LoadingState />;
    if (failed) {
      return (
        <div className="p-4">
          <ErrorState
            title={errorTitle ?? t("common.loadFailed")}
            description={errorDescription ?? t("common.loadFailedDescription")}
            onRetry={onRetry ?? (() => {})}
          />
        </div>
      );
    }
    if (visible.length === 0) {
      return (
        <div className="p-4">
          <EmptyState icon={empty.icon} title={empty.title} description={empty.description} action={empty.action} />
        </div>
      );
    }

    return (
      <Table aria-label={caption}>
        <TableHeader>
          <TableRow>
            {columns.map((col) => {
              const sorted = sort?.id === col.id ? sort.dir : null;
              return (
                <TableHead
                  key={col.id}
                  className={cn(
                    ALIGN[col.align ?? "start"],
                    col.hideOnMobile && "hidden md:table-cell",
                    col.className,
                  )}
                >
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.id)}
                      className="inline-flex items-center gap-1 font-medium hover:text-foreground"
                    >
                      {col.header}
                      {sorted === "asc" ? (
                        <ArrowUp className="size-3.5" aria-hidden />
                      ) : sorted === "desc" ? (
                        <ArrowDown className="size-3.5" aria-hidden />
                      ) : (
                        <ChevronsUpDown className="size-3.5 opacity-50" aria-hidden />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              );
            })}
            {actions ? <TableHead className="w-24 text-end">{t("common.actions")}</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((row) => (
            <TableRow key={getRowId(row)} className={rowClassName?.(row)}>
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  className={cn(
                    ALIGN[col.align ?? "start"],
                    col.hideOnMobile && "hidden md:table-cell",
                    col.className,
                  )}
                >
                  {col.cell(row)}
                </TableCell>
              ))}
              {actions ? <TableCell className="text-end">{actions(row)}</TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card shadow-sm", className)}>
      {hasToolbar ? (
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          {(searchText || serverSearch) ? (
            <SearchInput
              value={query}
              onChange={(val) => {
                if (serverSearch) serverSearch.onChange(val);
                else {
                  setClientSearch(val);
                  setClientPage(1);
                }
              }}
              placeholder={searchPlaceholder ?? t("common.search")}
              className="w-full sm:w-72"
            />
          ) : null}
          {toolbar ? <div className="flex flex-wrap items-center gap-2 ms-auto">{toolbar}</div> : null}
        </div>
      ) : null}

      <div className={cn(loading && rows && "opacity-60 transition-opacity")}>{renderBody()}</div>

      {showPagination ? (
        <Pagination
          page={page}
          pageSize={size}
          total={total}
          disabled={loading}
          onPageChange={(nextPage) => {
            if (serverPagination) serverPagination.onPageChange(nextPage);
            else setClientPage(nextPage);
          }}
        />
      ) : null}
    </div>
  );
}
