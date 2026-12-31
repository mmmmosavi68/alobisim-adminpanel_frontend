import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toLatinDigits } from "@/lib/formatting/digits";
import { useI18n } from "@/lib/i18n/i18n-context";
import { getCaptcha } from "@/services/auth.service";
import type { AuthConfigDto, CaptchaImageDto } from "@/types/auth";

export interface CaptchaPayload {
  captchaId: string;
  captchaCode: string;
}

export function useCaptcha(config: AuthConfigDto) {
  const { t } = useI18n();
  const [challenge, setChallenge] = useState<CaptchaImageDto | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    if (!config.captchaEnabled) return;
    setLoading(true);
    setFailed(false);
    setCode("");
    try {
      const next = await getCaptcha();
      setChallenge(next);
    } catch {
      setChallenge(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [config.captchaEnabled]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void refresh();
    }, 0);
    return () => window.clearTimeout(id);
  }, [refresh]);

  const payload: CaptchaPayload | null =
    challenge && code.trim()
      ? { captchaId: challenge.captchaId, captchaCode: code.trim() }
      : null;

  const element = config.captchaEnabled ? (
    <div className="flex flex-col items-center gap-2 rounded-lg border bg-muted/30 p-3" dir="ltr">
      <div className="flex items-center gap-3">
        {challenge ? (
          <img
            alt={t("auth.captcha.imageAlt")}
            src={`data:${challenge.contentType};base64,${challenge.imageBase64}`}
            className="h-14 w-36 rounded-md border bg-white object-contain"
          />
        ) : (
          <div className="grid h-14 w-36 place-items-center rounded-md border bg-background text-xs text-muted-foreground">
            {loading ? t("auth.captcha.loading") : t("auth.captcha.unavailable")}
          </div>
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("auth.captcha.refresh")}
          onClick={() => void refresh()}
          disabled={loading}
        >
          <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} aria-hidden />
        </Button>
      </div>
      <label htmlFor="captcha-code" className="text-xs font-medium">
        {t("auth.captcha.label")}
      </label>
      <Input
        id="captcha-code"
        value={code}
        onChange={(event) =>
          setCode(toLatinDigits(event.target.value).replace(/\D/g, "").slice(0, 8))
        }
        autoComplete="off"
        inputMode="numeric"
        maxLength={8}
        placeholder={t("auth.captcha.placeholder")}
        disabled={!challenge || loading}
        className="text-center tracking-widest"
      />
      {failed ? (
        <p role="alert" className="text-xs text-destructive">
          {t("auth.captcha.failed")}
        </p>
      ) : null}
    </div>
  ) : null;

  return { enabled: config.captchaEnabled, payload, reset: refresh, element };
}
