import { ChevronDown, LogOut, MonitorSmartphone, ShieldAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { useI18n } from "@/lib/i18n/i18n-context";
import { displayName, initialsOf } from "./user-identity";

export function UserMenu({ dir }: { dir: "rtl" | "ltr" }) {
  const { t, locale } = useI18n();
  const { user, signOut, signOutAll } = useAuth();
  const navigate = useNavigate();

  const roles = user
    ? user.roles
        .map((role) => (locale === "fa" ? role.nameFa : role.nameEn))
        .join(locale === "fa" ? "، " : ", ")
    : "";

  async function handleLogout() {
    await signOut();
    navigate("/login", { replace: true });
  }

  async function handleLogoutAll() {
    await signOutAll();
    toast.success(t("shell.user.loggedOutAll"));
    navigate("/login", { replace: true });
  }

  return (
    <DropdownMenu dir={dir}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("shell.user.menu")}
          className="flex h-10 items-center gap-1.5 rounded-lg ps-1 pe-2 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {user ? (
            <>
              <span className="grid size-7 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                {initialsOf(user)}
              </span>
              <span className="hidden max-w-32 truncate font-medium sm:block">
                {displayName(user)}
              </span>
            </>
          ) : (
            <>
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="hidden h-4 w-20 sm:block" />
            </>
          )}
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        {user ? (
          <>
            <DropdownMenuLabel className="font-normal">
              <p className="truncate font-medium">{displayName(user)}</p>
              {roles ? <p className="truncate text-xs text-muted-foreground">{roles}</p> : null}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : null}

        <DropdownMenuItem onSelect={() => navigate("/sessions")}>
          <MonitorSmartphone className="size-4" aria-hidden />
          {t("shell.user.sessionsLink")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void handleLogout()}>
          <LogOut className="size-4" aria-hidden />
          {t("common.logout")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void handleLogoutAll()}>
          <ShieldAlert className="size-4" aria-hidden />
          {t("shell.user.logoutAll")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
