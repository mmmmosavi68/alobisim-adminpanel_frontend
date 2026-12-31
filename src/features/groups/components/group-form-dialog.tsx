import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormAlert } from "@/components/shared/form-alert";
import { FormDialog } from "@/components/shared/form-dialog";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useApiError } from "@/hooks/use-api-error";
import { useI18n } from "@/lib/i18n/i18n-context";
import { createGroup, updateGroup } from "@/services/groups.service";
import type { GroupDto } from "@/types/groups";
import { createGroupSchema, type GroupFormValues } from "../schemas/group-schema";

export function GroupFormDialog({
  open,
  onOpenChange,
  group,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: GroupDto | null;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={group ? t("groups.form.editTitle") : t("groups.form.createTitle")}
      description={group ? t("groups.form.editDescription") : t("groups.form.createDescription")}
    >
      {open ? (
        <GroupForm
          key={group?.id ?? "new-group"}
          group={group}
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

function GroupForm({
  group,
  onCancel,
  onSaved,
}: {
  group: GroupDto | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const { errorText } = useApiError();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createGroupSchema({
        nameRequired: t("groups.form.nameRequired"),
        nameMax: t("groups.form.nameMax"),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<GroupFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      groupName: group?.groupName ?? "",
      isActive: group?.isActive ?? true,
    },
  });

  async function onSubmit(values: GroupFormValues) {
    setFormError(null);
    try {
      if (group) {
        await updateGroup(group.id, values);
        toast.success(t("groups.toast.updated"));
      } else {
        await createGroup(values);
        toast.success(t("groups.toast.created"));
      }
      onSaved();
    } catch (error) {
      setFormError(errorText(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <FormAlert message={formError} />

      <FormField
        id="group-name"
        label={t("groups.form.groupName")}
        error={errors.groupName?.message}
        {...register("groupName")}
      />

      <Controller
        control={control}
        name="isActive"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <Checkbox
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
            />
            <span>{t("groups.form.isActive")}</span>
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
