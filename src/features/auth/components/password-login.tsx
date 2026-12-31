import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/shared/form-alert";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useI18n } from "@/lib/i18n/i18n-context";
import {
  passwordLogin,
  resendLoginChallenge,
  verifyLoginChallenge,
} from "@/services/auth.service";
import type {
  AuthConfigDto,
  AuthResponseDto,
  LoginChallengeDto,
} from "@/types/auth";
import {
  createPasswordLoginSchema,
  type PasswordLoginValues,
} from "../schemas/login-schema";
import { AuthField } from "./auth-field";
import { OtpStep } from "./otp-step";
import { useCaptcha } from "./use-captcha";

type PasswordLoginProps = {
  config: AuthConfigDto;
  onAuthenticated: (auth: AuthResponseDto) => Promise<void>;
};

type Step =
  | { name: "credentials" }
  | { name: "otp"; challenge: LoginChallengeDto };

export function PasswordLogin({ config, onAuthenticated }: PasswordLoginProps) {
  const [step, setStep] = useState<Step>({ name: "credentials" });

  if (step.name === "otp") {
    const { challenge } = step;
    return (
      <OtpStep
        config={config}
        maskedMobile={challenge.maskedMobile}
        resendAfterSeconds={challenge.resendAfterSeconds}
        devCode={challenge.devCode}
        onVerify={async (code, captcha) => {
          const auth = await verifyLoginChallenge({
            challengeId: challenge.challengeId,
            code,
            captchaId: captcha?.captchaId,
            captchaCode: captcha?.captchaCode,
            deviceName: "AloBisim Web Admin",
          });
          await onAuthenticated(auth);
        }}
        onResend={async (captcha) => {
          const next = await resendLoginChallenge({
            challengeId: challenge.challengeId,
            captchaId: captcha?.captchaId,
            captchaCode: captcha?.captchaCode,
          });
          setStep({ name: "otp", challenge: next });
          return {
            resendAfterSeconds: next.resendAfterSeconds,
            devCode: next.devCode,
          };
        }}
        onBack={() => setStep({ name: "credentials" })}
      />
    );
  }

  return (
    <CredentialsForm
      config={config}
      onAuthenticated={onAuthenticated}
      onChallenge={(challenge) => setStep({ name: "otp", challenge })}
    />
  );
}

function CredentialsForm({
  config,
  onAuthenticated,
  onChallenge,
}: {
  config: AuthConfigDto;
  onAuthenticated: (auth: AuthResponseDto) => Promise<void>;
  onChallenge: (challenge: LoginChallengeDto) => void;
}) {
  const { t } = useI18n();
  const captcha = useCaptcha(config);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createPasswordLoginSchema({
        usernameRequired: t("auth.validation.usernameRequired"),
        passwordRequired: t("auth.validation.passwordRequired"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PasswordLoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: PasswordLoginValues) {
    setFormError(null);
    if (captcha.enabled && !captcha.payload) {
      setFormError(t("auth.errors.captchaRequired"));
      return;
    }

    try {
      const response = await passwordLogin({
        userName: values.username.trim(),
        password: values.password,
        captchaId: captcha.payload?.captchaId,
        captchaCode: captcha.payload?.captchaCode,
        deviceName: "AloBisim Web Admin",
      });

      if (response.requiresOtp && response.challenge) {
        onChallenge(response.challenge);
      } else if (response.auth) {
        await onAuthenticated(response.auth);
      }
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
        id="login-username"
        label={t("auth.username")}
        autoComplete="username"
        dir="ltr"
        placeholder={t("auth.usernamePlaceholder")}
        icon={<User className="size-4" />}
        error={errors.username?.message}
        {...register("username")}
      />

      <AuthField
        id="login-password"
        label={t("auth.password")}
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        dir="ltr"
        placeholder={t("auth.passwordPlaceholder")}
        icon={<Lock className="size-4" />}
        trailing={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
        }
        error={errors.password?.message}
        {...register("password")}
      />

      {captcha.element}

      <Button type="submit" disabled={isSubmitting} className="h-10 w-full rounded-full">
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t("auth.signingIn")}
          </>
        ) : (
          t("auth.signIn")
        )}
      </Button>
    </form>
  );
}
