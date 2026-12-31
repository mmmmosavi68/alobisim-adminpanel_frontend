import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField } from "@/components/shared/form-field";
import { SelectField } from "@/components/shared/select-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useApiError } from "@/hooks/use-api-error";
import { CODE_GROUP_SUB_CODE } from "@/lib/constants/codes";
import { useI18n } from "@/lib/i18n/i18n-context";
import { createCode, updateCode } from "@/services/codes.service";
import type { CodeDto, CreateCodeDto } from "@/types/codes";
import { createCodeSchema, type CodeFormValues } from "../schemas/code-schema";

type CodeFormSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: CodeDto | null;
  rootId: number;
  groups: CodeDto[];
  defaultParentId: number | null;
  onSaved: () => void;
};

export function CodeFormSheet({
  open,
  onOpenChange,
  code,
  rootId,
  groups,
  defaultParentId,
  onSaved,
}: CodeFormSheetProps) {
  const { t, dir } = useI18n();
  const isEdit = Boolean(code);
  const isGroup = code ? code.subCode === CODE_GROUP_SUB_CODE : defaultParentId === rootId;

  const sheetTitle = isGroup
    ? isEdit
      ? t("codes.form.editGroupTitle")
      : t("codes.form.createGroupTitle")
    : isEdit
      ? t("codes.form.editItemTitle")
      : t("codes.form.createItemTitle");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={dir === "rtl" ? "left" : "right"}
        className="w-full overflow-y-auto sm:max-w-md"
      >
        <SheetHeader className="border-b">
          <SheetTitle>{sheetTitle}</SheetTitle>
          <SheetDescription>{t("codes.form.description")}</SheetDescription>
        </SheetHeader>

        {open ? (
          <CodeFormBody
            key={`${code?.id ?? "new"}-${defaultParentId ?? "none"}`}
            code={code}
            isEdit={isEdit}
            isGroup={isGroup}
            rootId={rootId}
            groups={groups}
            defaultParentId={defaultParentId}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function CodeFormBody({
  code,
  isEdit,
  isGroup,
  rootId,
  groups,
  defaultParentId,
  onClose,
  onSaved,
}: {
  code: CodeDto | null;
  isEdit: boolean;
  isGroup: boolean;
  rootId: number;
  groups: CodeDto[];
  defaultParentId: number | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const { errorText } = useApiError();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createCodeSchema({
        titleRequired: t("codes.form.validation.titleRequired"),
        titleMax: t("codes.form.validation.titleMax"),
        primaryCodePositive: t("codes.form.validation.primaryCodePositive"),
        groupRequired: t("codes.form.validation.groupRequired"),
        subCodeMin: t("codes.form.validation.subCodeMin"),
        additionalMax: t("codes.form.validation.additionalMax"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CodeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: code
      ? {
          kind: code.subCode === CODE_GROUP_SUB_CODE ? "group" : "item",
          title: code.title,
          parentId: code.parentId ?? null,
          primaryCode: code.primaryCode != null ? String(code.primaryCode) : "",
          subCode: code.subCode != null ? String(code.subCode) : "",
          standardCode: code.standardCode != null ? String(code.standardCode) : "",
          additionalInformation: code.additionalInformation ?? "",
          isActive: code.isActive,
        }
      : {
          kind: isGroup ? "group" : "item",
          title: "",
          parentId: defaultParentId,
          primaryCode: "",
          subCode: "",
          standardCode: "",
          additionalInformation: "",
          isActive: true,
        },
  });

  async function onSubmit(values: CodeFormValues) {
    setFormError(null);
    const parentGroup = groups.find((g) => g.id === values.parentId);

    const payload: CreateCodeDto = {
      title: values.title.trim(),
      parentId: isGroup ? rootId : values.parentId!,
      primaryCode: isGroup
        ? Number(values.primaryCode)
        : (parentGroup?.primaryCode ?? (values.primaryCode ? Number(values.primaryCode) : null)),
      subCode: isGroup ? 0 : Number(values.subCode),
      standardCode: values.standardCode.trim() ? Number(values.standardCode.trim()) : null,
      additionalInformation: values.additionalInformation.trim() || null,
    };

    try {
      if (code) {
        await updateCode(code.id, { ...payload, isActive: values.isActive });
        toast.success(isGroup ? t("codes.toast.groupUpdated") : t("codes.toast.itemUpdated"));
      } else {
        await createCode(payload);
        toast.success(isGroup ? t("codes.toast.groupCreated") : t("codes.toast.itemCreated"));
      }
      onClose();
      onSaved();
    } catch (error) {
      setFormError(errorText(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-4 p-4">
      <FormAlert message={formError} />

      <FormField
        id="code-title"
        label={t("codes.form.title")}
        error={errors.title?.message}
        {...register("title")}
      />

      {!isGroup ? (
        <Controller
          control={control}
          name="parentId"
          render={({ field }) => (
            <SelectField
              label={t("codes.form.parentGroup")}
              options={groups.map((g) => ({
                value: g.id,
                label: `${g.title} (${g.primaryCode ?? "—"})`,
              }))}
              value={field.value}
              onChange={field.onChange}
              error={errors.parentId?.message}
            />
          )}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {isGroup ? (
          <FormField
            id="code-primary"
            label={t("codes.form.primaryCode")}
            dir="ltr"
            inputMode="numeric"
            error={errors.primaryCode?.message}
            {...register("primaryCode")}
          />
        ) : (
          <FormField
            id="code-sub"
            label={t("codes.form.subCode")}
            dir="ltr"
            inputMode="numeric"
            error={errors.subCode?.message}
            {...register("subCode")}
          />
        )}

        <FormField
          id="code-standard"
          label={t("codes.form.standardCode")}
          dir="ltr"
          inputMode="numeric"
          error={errors.standardCode?.message}
          {...register("standardCode")}
        />
      </div>

      <FormField
        id="code-additional"
        label={t("codes.form.additionalInformation")}
        error={errors.additionalInformation?.message}
        {...register("additionalInformation")}
      />

      {isEdit ? (
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={field.value}
                onCheckedChange={(next) => field.onChange(Boolean(next))}
              />
              <span>{t("codes.form.isActive")}</span>
            </label>
          )}
        />
      ) : null}

      <SheetFooter className="border-t px-0 pt-4">
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {isSubmitting ? t("common.saving") : t("common.save")}
        </Button>
      </SheetFooter>
    </form>
  );
}
