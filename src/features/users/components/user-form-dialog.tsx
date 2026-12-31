import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/shared/date-time-picker";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { SelectField } from "@/components/shared/select-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { USER_CODE_GROUPS } from "@/lib/constants/codes";
import { normalizeMobile, toLatinDigits } from "@/lib/formatting/digits";
import { useI18n } from "@/lib/i18n/i18n-context";
import { getCodeItemsByPrimaryCode } from "@/services/codes.service";
import { createUser, updateUser } from "@/services/users.service";
import type { CodeDto } from "@/types/codes";
import type { RoleDto, UserSelectDto } from "@/types/users";
import { createUserSchema, type UserFormValues } from "../schemas/user-schema";

type UserFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserSelectDto | null;
  roles: RoleDto[] | undefined;
  rolesFailed: boolean;
  onRetryRoles: () => void;
  onSaved: () => void;
};



function defaultExpireDate(value?: string | null): string {
  if (value && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  return nextYear.toISOString().slice(0, 10);
}

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  roles,
  rolesFailed,
  onRetryRoles,
  onSaved,
}: UserFormDialogProps) {
  const { t } = useI18n();

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={user ? t("users.form.editTitle") : t("users.form.createTitle")}
      description={user ? t("users.form.editDescription") : t("users.form.createDescription")}
    >
      {open ? (
        <UserForm
          key={user?.id ?? "new-user"}
          user={user}
          roles={roles}
          rolesFailed={rolesFailed}
          onRetryRoles={onRetryRoles}
          onCancel={() => onOpenChange(false)}
          onSaved={() => {
            onOpenChange(false);
            onSaved();
          }}
        />
      ) : null}
    </FormDialog>
  );
}

function UserForm({
  user,
  roles,
  rolesFailed,
  onRetryRoles,
  onCancel,
  onSaved,
}: {
  user: UserSelectDto | null;
  roles: RoleDto[] | undefined;
  rolesFailed: boolean;
  onRetryRoles: () => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { t, locale } = useI18n();
  const { errorText } = useApiError();
  const [formError, setFormError] = useState<string | null>(null);
  const [codesRetryCount, setCodesRetryCount] = useState(0);
  const codesRemote = useRemoteData(`user-form-codes-${codesRetryCount}`, async (signal) => {
    const [gender, maritalStatus, religion, leftHanded, nationality] = await Promise.all([
      getCodeItemsByPrimaryCode(USER_CODE_GROUPS.gender, signal),
      getCodeItemsByPrimaryCode(USER_CODE_GROUPS.maritalStatus, signal),
      getCodeItemsByPrimaryCode(USER_CODE_GROUPS.religion, signal),
      getCodeItemsByPrimaryCode(USER_CODE_GROUPS.leftHanded, signal),
      getCodeItemsByPrimaryCode(USER_CODE_GROUPS.nationality, signal),
    ]);
    return { gender, maritalStatus, religion, leftHanded, nationality };
  });

  const codeOptions = codesRemote.data ?? null;
  const codesLoading = codesRemote.loading;
  const codesFailed = codesRemote.failed;

  const schema = useMemo(
    () =>
      createUserSchema({
        usernameFormat: t("users.form.validation.usernameFormat"),
        firstNameRequired: t("users.form.validation.firstNameRequired"),
        lastNameRequired: t("users.form.validation.lastNameRequired"),
        phoneInvalid: t("users.form.validation.phoneInvalid"),
        emailInvalid: t("users.form.validation.emailInvalid"),
        nationalCodeInvalid: t("users.form.validation.nationalCodeInvalid"),
        passwordMin: t("users.form.validation.passwordMin"),
        rolesRequired: t("users.form.validation.rolesRequired"),
        expireDateRequired: t("users.form.validation.expireDateRequired"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      userName: user?.userName ?? "",
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      fatherName: user?.fatherName ?? "",
      phoneNumber: user?.phoneNumber ?? "",
      emailAddress: user?.emailAddress ?? "",
      nationalCode: user?.nationalCode ?? "",
      gender: user?.gender != null ? String(user.gender) : "",
      maritalStatus: user?.maritalStatus != null ? String(user.maritalStatus) : "",
      religion: user?.religion != null ? String(user.religion) : "",
      leftHanded: user?.leftHanded != null ? String(user.leftHanded) : "",
      nationality: user?.nationality != null ? String(user.nationality) : "",
      expireDate: defaultExpireDate(user?.expireDate),
      password: "",
      roleIds: user?.roles.map((r) => r.id) ?? [],
      isActive: user?.isActive ?? true,
    },
  });

  async function onSubmit(values: UserFormValues) {
    setFormError(null);

    const toOptionalInt = (val?: string) => (val && val.trim() !== "" ? Number(val) : null);

    try {
      if (user) {
        await updateUser(user.id, {
          userName: values.userName.trim(),
          phoneNumber: normalizeMobile(values.phoneNumber),
          emailAddress: values.emailAddress.trim() || "",
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          fatherName: values.fatherName?.trim() || null,
          nationalCode: toLatinDigits(values.nationalCode.trim()),
          gender: toOptionalInt(values.gender),
          maritalStatus: toOptionalInt(values.maritalStatus),
          religion: toOptionalInt(values.religion),
          leftHanded: toOptionalInt(values.leftHanded),
          nationality: toOptionalInt(values.nationality),
          expireDate: `${values.expireDate}T23:59:59Z`,
          password: values.password.trim() ? values.password : null,
          roleIds: values.roleIds,
          isActive: values.isActive,
        });
        toast.success(t("users.toast.updated"));
      } else {
        await createUser({
          userName: values.userName.trim(),
          phoneNumber: normalizeMobile(values.phoneNumber),
          emailAddress: values.emailAddress.trim() || null,
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          fatherName: values.fatherName?.trim() || null,
          nationalCode: toLatinDigits(values.nationalCode.trim()),
          gender: toOptionalInt(values.gender),
          maritalStatus: toOptionalInt(values.maritalStatus),
          religion: toOptionalInt(values.religion),
          leftHanded: toOptionalInt(values.leftHanded),
          nationality: toOptionalInt(values.nationality),
          expireDate: `${values.expireDate}T23:59:59Z`,
          password: values.password.trim() ? values.password : null,
          roleIds: values.roleIds,
          isActive: values.isActive,
        });
        toast.success(t("users.toast.created"));
      }
      onSaved();
    } catch (error) {
      setFormError(errorText(error));
    }
  }

  function renderCodeSelect(
    name: "gender" | "maritalStatus" | "religion" | "leftHanded" | "nationality",
    label: string,
    items: CodeDto[] | undefined,
  ) {
    const validItems = (items ?? []).filter(
      (item): item is CodeDto & { subCode: number } =>
        typeof item.subCode === "number" && item.subCode > 0,
    );
    return (
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <SelectField
            label={label}
            options={validItems.map((item) => ({
              value: String(item.subCode),
              label: item.title,
            }))}
            loading={codesLoading}
            disabled={codesLoading || codesFailed}
            value={field.value || null}
            onChange={(val) => field.onChange(val)}
            onClear={() => field.onChange("")}
            error={errors[name]?.message}
          />
        )}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <FormAlert message={formError} />

      {codesFailed ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning"
        >
          <span>{t("users.form.codesLoadFailed")}</span>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() => setCodesRetryCount((c) => c + 1)}
          >
            {t("common.retry")}
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="user-username"
          label={t("users.form.username")}
          dir="ltr"
          autoComplete="off"
          error={errors.userName?.message}
          {...register("userName")}
        />
        <FormField
          id="user-national-code"
          label={t("users.form.nationalCode")}
          dir="ltr"
          inputMode="numeric"
          maxLength={10}
          error={errors.nationalCode?.message}
          {...register("nationalCode")}
        />
        <FormField
          id="user-first-name"
          label={t("users.form.firstName")}
          error={errors.firstName?.message}
          {...register("firstName")}
        />
        <FormField
          id="user-last-name"
          label={t("users.form.lastName")}
          error={errors.lastName?.message}
          {...register("lastName")}
        />
        <FormField
          id="user-father-name"
          label={t("users.form.fatherName")}
          error={errors.fatherName?.message}
          {...register("fatherName")}
        />
        <FormField
          id="user-phone"
          label={t("users.form.phone")}
          type="tel"
          dir="ltr"
          inputMode="tel"
          error={errors.phoneNumber?.message}
          {...register("phoneNumber")}
        />
        <FormField
          id="user-email"
          label={t("users.form.email")}
          type="email"
          dir="ltr"
          error={errors.emailAddress?.message}
          {...register("emailAddress")}
        />
        <Controller
          control={control}
          name="expireDate"
          render={({ field }) => (
            <DateTimePicker
              id="user-expire-date"
              label={t("users.form.expireDate")}
              mode="date"
              value={field.value}
              onChange={field.onChange}
              clearable={false}
              error={errors.expireDate?.message}
            />
          )}
        />
        {renderCodeSelect("gender", t("users.form.gender"), codeOptions?.gender)}
        {renderCodeSelect("maritalStatus", t("users.form.maritalStatus"), codeOptions?.maritalStatus)}
        {renderCodeSelect("religion", t("users.form.religion"), codeOptions?.religion)}
        {renderCodeSelect("leftHanded", t("users.form.leftHanded"), codeOptions?.leftHanded)}
        {renderCodeSelect("nationality", t("users.form.nationality"), codeOptions?.nationality)}
        <FormField
          id="user-password"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          label={user ? t("users.form.passwordHintEdit") : t("users.form.password")}
          error={errors.password?.message}
          {...register("password")}
        />
      </div>

      {/* Roles */}
      <div className="space-y-2 rounded-lg border p-3">
        <Label>{t("users.form.roles")}</Label>
        {rolesFailed ? (
          <div className="flex items-center justify-between text-xs text-destructive">
            <span>{t("users.form.rolesLoadFailed")}</span>
            <Button type="button" variant="link" size="sm" onClick={onRetryRoles}>
              {t("common.retry")}
            </Button>
          </div>
        ) : !roles ? (
          <div className="flex gap-2">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-7 w-24" />
          </div>
        ) : (
          <Controller
            control={control}
            name="roleIds"
            render={({ field }) => (
              <div className="flex flex-wrap gap-3">
                {roles.map((role) => {
                  const checked = field.value.includes(role.id);
                  return (
                    <label
                      key={role.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          if (next) field.onChange([...field.value, role.id]);
                          else field.onChange(field.value.filter((id) => id !== role.id));
                        }}
                      />
                      <span>{locale === "fa" ? role.nameFa : role.nameEn}</span>
                    </label>
                  );
                })}
              </div>
            )}
          />
        )}
        {errors.roleIds?.message ? (
          <p role="alert" className="text-xs text-destructive">
            {errors.roleIds.message}
          </p>
        ) : null}
      </div>

      {/* Active status */}
      <Controller
        control={control}
        name="isActive"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
            />
            <span>{t("users.form.isActive")}</span>
          </label>
        )}
      />

      <div className="flex justify-end gap-2 border-t pt-4">
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {isSubmitting ? t("common.saving") : t("common.save")}
        </Button>
      </div>
    </form>
  );
}
