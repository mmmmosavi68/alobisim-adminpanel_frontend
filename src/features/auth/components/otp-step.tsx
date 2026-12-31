import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/shared/form-alert";
import { getApiErrorMessage } from "@/lib/api/errors";
import { toLatinDigits } from "@/lib/formatting/digits";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { AuthConfigDto } from "@/types/auth";
import { createOtpSchema, type OtpValues } from "../schemas/login-schema";
import { AuthField } from "./auth-field";
import { useCaptcha, type CaptchaPayload } from "./use-captcha";

type OtpStepProps = {
  config: AuthConfigDto;
  maskedMobile: string;
  resendAfterSeconds: number;
  devCode?: string | null;
  onVerify: (code: string, captcha?: CaptchaPayload) => Promise<void>;
  onResend: (captcha?: CaptchaPayload) => Promise<{
    resendAfterSeconds: number;
    devCode?: string | null;
  }>;
  onBack: () => void;
};

export function OtpStep({
  config,
  maskedMobile,
  resendAfterSeconds,
  devCode: initialDevCode,
  onVerify,
  onResend,
  onBack,
}: OtpStepProps) {
  const { t, formatNumber } = useI18n();
  const captcha = useCaptcha(config);

  const [formError, setFormError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(resendAfterSeconds);
  const [resending, setResending] = useState(false);
  const [devCode, setDevCode] = useState<string | null | undefined>(initialDevCode);

  const schema = useMemo(
    () =>
      createOtpSchema(
        config.otpLength,
        t("auth.validation.otpInvalid", { length: formatNumber(config.otpLength) }),
      ),
    [config.otpLength, t, formatNumber],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OtpValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
  });

  const { onChange: onCodeChange, ...codeField } = register("code");

  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);

  function captchaMissing() {
    if (captcha.enabled && !captcha.payload) {
      setFormError(t("auth.errors.captchaRequired"));
      return true;
    }
    return false;
  }

  async function onSubmit(values: OtpValues) {
    setFormError(null);
    if (captchaMissing()) return;

    try {
      await onVerify(values.code, captcha.payload ?? undefined);
    } catch (error) {
      setFormError(getApiErrorMessage(error, t("auth.errors.generic")));
    } finally {
      void captcha.reset();
    }
  }

  async function resend() {
    setFormError(null);
    if (captchaMissing()) return;

    setResending(true);
    try {
      const result = await onResend(captcha.payload ?? undefined);
      setSeconds(result.resendAfterSeconds);
      if (result.devCode !== undefined) setDevCode(result.devCode);
    } catch (error) {
      setFormError(getApiErrorMessage(error, t("auth.errors.generic")));
    } finally {
      setResending(false);
      void captcha.reset();
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="text-center">
        <h2 className="text-lg font-semibold">{t("auth.otp.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("auth.otp.sentTo", { phone: `\u2066${maskedMobile}\u2069` })}
        </p>
        {devCode ? (
          <p className="mt-2 inline-block rounded-md bg-info/10 px-2.5 py-1 text-xs font-medium text-info">
            {t("auth.otp.devCodeHint", { code: devCode })}
          </p>
        ) : null}
      </div>

      <FormAlert message={formError} />

      <AuthField
        id="otp-code"
        label={t("auth.otp.code")}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={config.otpLength}
        dir="ltr"
        placeholder={"-".repeat(config.otpLength)}
        className="text-center text-lg tracking-[0.5em]"
        error={errors.code?.message}
        {...codeField}
        onChange={(event) => {
          event.target.value = toLatinDigits(event.target.value)
            .replace(/\D/g, "")
            .slice(0, config.otpLength);
          return onCodeChange(event);
        }}
      />

      {captcha.element}

      <Button type="submit" disabled={isSubmitting} className="h-10 w-full rounded-full">
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t("auth.otp.verifying")}
          </>
        ) : (
          t("auth.otp.verify")
        )}
      </Button>

      <div className="flex items-center justify-between text-sm">
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t("auth.otp.back")}
        </Button>

        {seconds > 0 ? (
          <span className="text-muted-foreground" aria-live="polite">
            {t("auth.otp.resendIn", { seconds: formatNumber(seconds) })}
          </span>
        ) : (
          <Button type="button" variant="link" size="sm" disabled={resending} onClick={() => void resend()}>
            {t("auth.otp.resend")}
          </Button>
        )}
      </div>
    </form>
  );
}
