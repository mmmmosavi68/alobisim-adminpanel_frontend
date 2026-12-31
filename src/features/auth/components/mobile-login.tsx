import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Smartphone } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/shared/form-alert";
import { getApiErrorMessage } from "@/lib/api/errors";
import { maskMobile, normalizeMobile } from "@/lib/formatting/digits";
import { useI18n } from "@/lib/i18n/i18n-context";
import { requestOtp, verifyOtp } from "@/services/auth.service";
import type { AuthConfigDto, AuthResponseDto } from "@/types/auth";
import { createMobileSchema, type MobileValues } from "../schemas/login-schema";
import { AuthField } from "./auth-field";
import { OtpStep } from "./otp-step";
import { useCaptcha } from "./use-captcha";

type MobileLoginProps = {
  config: AuthConfigDto;
  onAuthenticated: (auth: AuthResponseDto) => Promise<void>;
};

type Step =
  | { name: "mobile" }
  | { name: "otp"; mobile: string; resendAfterSeconds: number; devCode?: string | null };

export function MobileLogin({ config, onAuthenticated }: MobileLoginProps) {
  const [step, setStep] = useState<Step>({ name: "mobile" });

  if (step.name === "otp") {
    const { mobile } = step;
    return (
      <OtpStep
        config={config}
        maskedMobile={maskMobile(mobile)}
        resendAfterSeconds={step.resendAfterSeconds}
        devCode={step.devCode}
        onVerify={async (code, captcha) => {
          const auth = await verifyOtp({
            mobileNumber: mobile,
            code,
            captchaId: captcha?.captchaId,
            captchaCode: captcha?.captchaCode,
            deviceName: "AloBisim Web Admin",
          });
          await onAuthenticated(auth);
        }}
        onResend={async (captcha) => {
          const result = await requestOtp({
            mobileNumber: mobile,
            captchaId: captcha?.captchaId,
            captchaCode: captcha?.captchaCode,
          });
          return {
            resendAfterSeconds: result.resendAfterSeconds,
            devCode: result.devCode,
          };
        }}
        onBack={() => setStep({ name: "mobile" })}
      />
    );
  }

  return (
    <MobileForm
      config={config}
      onSent={(mobile, resendAfterSeconds, devCode) =>
        setStep({ name: "otp", mobile, resendAfterSeconds, devCode })
      }
    />
  );
}

function MobileForm({
  config,
  onSent,
}: {
  config: AuthConfigDto;
  onSent: (mobile: string, resendAfterSeconds: number, devCode?: string | null) => void;
}) {
  const { t } = useI18n();
  const captcha = useCaptcha(config);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createMobileSchema({
        mobileRequired: t("auth.validation.mobileRequired"),
        mobileInvalid: t("auth.validation.mobileInvalid"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MobileValues>({
    resolver: zodResolver(schema),
    defaultValues: { mobile: "" },
  });

  async function onSubmit(values: MobileValues) {
    setFormError(null);
    if (captcha.enabled && !captcha.payload) {
      setFormError(t("auth.errors.captchaRequired"));
      return;
    }

    const mobile = normalizeMobile(values.mobile);

    try {
      const result = await requestOtp({
        mobileNumber: mobile,
        captchaId: captcha.payload?.captchaId,
        captchaCode: captcha.payload?.captchaCode,
      });
      onSent(mobile, result.resendAfterSeconds, result.devCode);
    } catch (error) {
      setFormError(getApiErrorMessage(error, t("auth.errors.generic")));
    } finally {
      void captcha.reset();
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <FormAlert message={formError} />

      <AuthField
        id="mobile-number"
        label={t("auth.mobile")}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        placeholder={t("auth.mobilePlaceholder")}
        icon={<Smartphone className="size-4" />}
        error={errors.mobile?.message}
        {...register("mobile")}
      />

      {captcha.element}

      <Button type="submit" disabled={isSubmitting} className="h-10 w-full rounded-full">
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t("auth.sendingCode")}
          </>
        ) : (
          t("auth.sendCode")
        )}
      </Button>
    </form>
  );
}
