import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRemoteData } from "@/hooks/use-remote-data";
import { safeReturnUrl } from "@/lib/constants/routes";
import { useI18n } from "@/lib/i18n/i18n-context";
import { getAuthConfig } from "@/services/auth.service";
import type { AuthResponseDto } from "@/types/auth";
import { useAuth } from "../auth-context";
import { MobileLogin } from "./mobile-login";
import { PasswordLogin } from "./password-login";

type Method = "mobile" | "password";

export function LoginCard() {
  const { t, dir } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const { completeLogin } = useAuth();

  const { data: config, failed, reload } = useRemoteData("auth-config", getAuthConfig);
  const [tab, setTab] = useState<Method>("password");

  const methods: Method[] = [];
  if (config?.mobileLoginEnabled) methods.push("mobile");
  if (config?.passwordLoginEnabled) methods.push("password");

  const active: Method = methods.includes(tab) ? tab : (methods[0] ?? "mobile");

  async function handleAuthenticated(auth: AuthResponseDto) {
    await completeLogin(auth);
    const raw = new URLSearchParams(location.search).get("returnUrl");
    navigate(safeReturnUrl(raw), { replace: true });
  }

  let body: React.ReactNode;

  if (failed) {
    body = (
      <div role="alert" className="flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-destructive">{t("auth.loadFailed")}</p>
        <Button variant="outline" onClick={reload}>
          {t("common.retry")}
        </Button>
      </div>
    );
  } else if (!config) {
    body = (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full rounded-full" />
      </div>
    );
  } else if (methods.length === 0) {
    body = (
      <p role="alert" className="text-center text-sm text-muted-foreground">
        {t("auth.noMethods")}
      </p>
    );
  } else if (methods.length === 1) {
    body =
      active === "mobile" ? (
        <MobileLogin config={config} onAuthenticated={handleAuthenticated} />
      ) : (
        <PasswordLogin config={config} onAuthenticated={handleAuthenticated} />
      );
  } else {
    body = (
      <div className="flex flex-col gap-5" dir={dir}>
        <div role="tablist" aria-label={t("auth.title")} className="grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            role="tab"
            aria-selected={active === "mobile"}
            aria-controls="login-method-panel"
            onClick={() => setTab("mobile")}
            className={[
              "flex min-h-12 items-center justify-center rounded-lg border px-3 py-3 text-sm font-semibold transition-all duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              active === "mobile"
                ? "border-primary bg-primary/10 text-primary shadow-sm"
                : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-muted",
            ].join(" ")}
          >
            {t("auth.tabs.mobile")}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={active === "password"}
            aria-controls="login-method-panel"
            onClick={() => setTab("password")}
            className={[
              "flex min-h-12 items-center justify-center rounded-lg border px-3 py-3 text-sm font-semibold transition-all duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
              active === "password"
                ? "border-primary bg-primary/10 text-primary shadow-sm"
                : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-muted",
            ].join(" ")}
          >
            {t("auth.tabs.password")}
          </button>
        </div>

        <div id="login-method-panel" role="tabpanel" className="w-full min-w-0">
          {active === "mobile" ? (
            <MobileLogin config={config} onAuthenticated={handleAuthenticated} />
          ) : (
            <PasswordLogin config={config} onAuthenticated={handleAuthenticated} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border bg-card/85 shadow-lg backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-linear-to-b from-foreground/5 to-transparent" />

      <div className="relative px-6 pb-6 pt-8 sm:px-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/logo.svg"
            alt={t("common.logoAlt")}
            className="mb-4 size-14 rounded-xl shadow-sm"
          />
          <h1 className="text-2xl font-bold">{t("auth.title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("auth.subtitle")}</p>
        </div>

        {body}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          {t("auth.apiHint")}
        </p>
      </div>
    </div>
  );
}
