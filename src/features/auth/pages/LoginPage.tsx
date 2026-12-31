import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LocaleSwitcher } from "@/components/shared/locale-switcher";
import { PaletteSwitcher } from "@/components/shared/palette-switcher";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { safeReturnUrl } from "@/lib/constants/routes";
import { useAuth } from "../auth-context";
import { LoginCard } from "../components/login-card";

export function LoginPage() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (status === "authenticated") {
      const raw = new URLSearchParams(location.search).get("returnUrl");
      navigate(safeReturnUrl(raw), { replace: true });
    }
  }, [status, navigate, location.search]);

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      {/* Subtle decorative radial backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 start-1/2 size-[520px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="fixed end-4 top-4 z-20 flex items-center gap-1 rounded-xl border bg-card/80 p-1 shadow-sm backdrop-blur-md">
        <LocaleSwitcher />
        <PaletteSwitcher />
        <ThemeToggle />
      </div>

      <LoginCard />
    </div>
  );
}
