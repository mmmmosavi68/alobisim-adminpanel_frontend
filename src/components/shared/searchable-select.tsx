import { Check, ChevronsUpDown, Loader2, Search, X } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { matchesSearch } from "@/lib/formatting/normalize";
import { useI18n } from "@/lib/i18n/i18n-context";
import { cn } from "@/lib/utils";

export type SearchableOption<V extends string | number = string | number> = {
  value: V;
  label: string;
  description?: string;
  keywords?: Array<string | number | null | undefined>;
  disabled?: boolean;
};

export type SearchableSelectProps<V extends string | number> = {
  options: ReadonlyArray<SearchableOption<V>>;
  value: V | null | undefined;
  onChange: (value: V) => void;
  onClear?: () => void;
  id?: string;
  name?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  required?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
};

export function SearchableSelect<V extends string | number>({
  options,
  value,
  onChange,
  onClear,
  id,
  name,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled = false,
  loading = false,
  error,
  required,
  className,
  ...aria
}: SearchableSelectProps<V>) {
  const { t } = useI18n();
  const uid = useId();
  const listId = `${uid}-list`;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;
  const isDisabled = disabled || loading;

  const filtered = useMemo(
    () =>
      options.filter((o) =>
        matchesSearch(query, o.label, o.description, ...(o.keywords ?? [])),
      ),
    [options, query],
  );

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function openList() {
    if (isDisabled) return;
    const idx = options.findIndex((o) => o.value === value);
    setQuery("");
    setActive(Math.max(idx, 0));
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  function close(restoreFocus = true) {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }

  function pick(option: SearchableOption<V>) {
    if (option.disabled) return;
    onChange(option.value);
    close();
  }

  function move(delta: number) {
    if (filtered.length === 0) return;
    let next = active;
    for (let i = 0; i < filtered.length; i += 1) {
      next = (next + delta + filtered.length) % filtered.length;
      if (!filtered[next].disabled) break;
    }
    setActive(next);
  }

  function onSearchKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        move(-1);
        break;
      case "Enter":
        e.preventDefault();
        if (filtered[active]) pick(filtered[active]);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
    }
  }

  function onTriggerKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList();
    }
  }

  const activeId = filtered[active] ? `${uid}-opt-${active}` : undefined;
  const showClear = Boolean(onClear) && selected !== null && !isDisabled;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <div className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-busy={loading || undefined}
          aria-label={aria["aria-label"]}
          aria-labelledby={aria["aria-labelledby"]}
          disabled={isDisabled}
          onClick={() => (open ? close() : openList())}
          onKeyDown={onTriggerKeyDown}
          className={cn(
            "flex h-(--density-control) w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-start text-sm shadow-xs outline-none transition-colors hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60",
            error && "border-destructive focus-visible:ring-destructive/30",
            showClear && "pe-14",
          )}
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>
            {loading
              ? t("common.select.loading")
              : (selected?.label ?? placeholder ?? t("common.select.placeholder"))}
          </span>
          {loading ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin text-muted-foreground" aria-hidden />
          ) : (
            <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          )}
        </button>

        {showClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label={t("common.select.clear")}
            className="absolute end-8 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>

      {name ? <input type="hidden" name={name} value={selected ? String(selected.value) : ""} /> : null}

      {error ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      {open ? (
        <div className="absolute start-0 top-full z-50 mt-1 w-full min-w-56 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md">
          <div className="relative border-b p-1.5">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              ref={inputRef}
              role="searchbox"
              aria-label={searchPlaceholder ?? t("common.select.searchPlaceholder")}
              aria-controls={listId}
              aria-activedescendant={activeId}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKeyDown}
              placeholder={searchPlaceholder ?? t("common.select.searchPlaceholder")}
              maxLength={100}
              autoComplete="off"
              className="h-7 w-full rounded-sm bg-transparent ps-7 pe-2 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground" role="status">
              {emptyText ?? t("common.select.empty")}
            </p>
          ) : (
            <ul ref={listRef} id={listId} role="listbox" className="max-h-60 overflow-y-auto p-1">
              {filtered.map((option, index) => {
                const isSelected = option.value === value;
                const isFocused = index === active;
                return (
                  <li
                    key={String(option.value)}
                    id={`${uid}-opt-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(option)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-sm select-none",
                      isFocused && "bg-accent text-accent-foreground",
                      isSelected && "font-medium text-primary",
                      option.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{option.label}</p>
                      {option.description ? (
                        <p className="truncate text-xs text-muted-foreground">{option.description}</p>
                      ) : null}
                    </div>
                    {isSelected ? <Check className="size-3.5 shrink-0" aria-hidden /> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
