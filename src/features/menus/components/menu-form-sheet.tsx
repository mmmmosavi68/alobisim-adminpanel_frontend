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
import { useI18n } from "@/lib/i18n/i18n-context";
import { createMenu, updateMenu } from "@/services/menus.service";
import type { CreateMenuDto, MenuDto } from "@/types/menus";
import { createMenuSchema, type MenuFormValues } from "../schemas/menu-schema";

type MenuFormSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menu: MenuDto | null;
  menus: MenuDto[];
  defaultParentId?: string | null;
  onSaved: () => void;
};

function getDescendantIds(menuId: string, menus: MenuDto[]): Set<string> {
  const result = new Set<string>([menuId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of menus) {
      if (item.parentId && result.has(item.parentId) && !result.has(item.id)) {
        result.add(item.id);
        changed = true;
      }
    }
  }
  return result;
}

function buildParentOptions(menus: MenuDto[], excludedIds: Set<string>) {
  const available = menus.filter((m) => !excludedIds.has(m.id));
  const byId = new Map(available.map((m) => [m.id, m]));
  const children = new Map<string | null, MenuDto[]>();

  for (const item of available) {
    const pid = item.parentId && byId.has(item.parentId) ? item.parentId : null;
    const list = children.get(pid) ?? [];
    list.push(item);
    children.set(pid, list);
  }

  const options: { value: string; label: string }[] = [];
  function visit(pid: string | null, depth: number) {
    const list = children.get(pid) ?? [];
    list.sort(
      (a, b) =>
        (a.pageCode ?? Number.MAX_SAFE_INTEGER) -
        (b.pageCode ?? Number.MAX_SAFE_INTEGER),
    );
    for (const item of list) {
      options.push({
        value: item.id,
        label: `${"　".repeat(depth)}${depth > 0 ? "└ " : ""}${item.menuTitle}`,
      });
      visit(item.id, depth + 1);
    }
  }
  visit(null, 0);
  return options;
}

export function MenuFormSheet({
  open,
  onOpenChange,
  menu,
  menus,
  defaultParentId = null,
  onSaved,
}: MenuFormSheetProps) {
  const { t, dir } = useI18n();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={dir === "rtl" ? "left" : "right"}
        className="w-full overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="border-b">
          <SheetTitle>
            {menu ? t("menus.form.editTitle") : t("menus.form.createTitle")}
          </SheetTitle>
          <SheetDescription>
            {menu ? t("menus.form.editDescription") : t("menus.form.createDescription")}
          </SheetDescription>
        </SheetHeader>

        {open ? (
          <MenuFormBody
            key={`${menu?.id ?? "new"}-${defaultParentId ?? "root"}`}
            menu={menu}
            menus={menus}
            defaultParentId={defaultParentId}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function MenuFormBody({
  menu,
  menus,
  defaultParentId,
  onClose,
  onSaved,
}: {
  menu: MenuDto | null;
  menus: MenuDto[];
  defaultParentId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const { errorText } = useApiError();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createMenuSchema({
        titleRequired: t("menus.form.validation.titleRequired"),
        titleMax: t("menus.form.validation.titleMax"),
        parentInvalid: t("menus.form.validation.parentInvalid"),
        orderInteger: t("menus.form.validation.orderInteger"),
      }),
    [t],
  );

  const excluded = useMemo(
    () => (menu ? getDescendantIds(menu.id, menus) : new Set<string>()),
    [menu, menus],
  );

  const parentOptions = useMemo(
    () => buildParentOptions(menus, excluded),
    [menus, excluded],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<MenuFormValues>({
    resolver: zodResolver(schema),
    defaultValues: menu
      ? {
          menuTitle: menu.menuTitle,
          parentId: menu.parentId ?? null,
          pageCode: menu.pageCode != null ? String(menu.pageCode) : "",
          path: menu.path ?? "",
          link: menu.link ?? "",
          version: menu.version ?? "1",
          controllerName: menu.controllerName ?? "",
          actionName: menu.actionName ?? "",
          icon: menu.icon ?? "",
          cssClass: menu.cssClass ?? "",
          showMenu: menu.showMenu ?? true,
          isActive: menu.isActive,
        }
      : {
          menuTitle: "",
          parentId: defaultParentId,
          pageCode: "",
          path: "",
          link: "",
          version: "1",
          controllerName: "",
          actionName: "",
          icon: "",
          cssClass: "nav-item",
          showMenu: true,
          isActive: true,
        },
  });

  async function onSubmit(values: MenuFormValues) {
    setFormError(null);
    const payload: CreateMenuDto = {
      menuTitle: values.menuTitle.trim(),
      parentId: values.parentId || null,
      pageCode: values.pageCode.trim() ? Number(values.pageCode.trim()) : null,
      path: values.path.trim() || null,
      link: values.link.trim() || null,
      version: values.version.trim() || null,
      controllerName: values.controllerName.trim() || null,
      actionName: values.actionName.trim() || null,
      icon: values.icon.trim() || null,
      cssClass: values.cssClass.trim() || null,
      showMenu: values.showMenu,
      isActive: values.isActive,
    };

    try {
      if (menu) {
        await updateMenu(menu.id, payload);
        toast.success(t("menus.toast.updated"));
      } else {
        await createMenu(payload);
        toast.success(t("menus.toast.created"));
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
        id="menu-title"
        label={t("menus.form.menuTitle")}
        error={errors.menuTitle?.message}
        {...register("menuTitle")}
      />

      <Controller
        control={control}
        name="parentId"
        render={({ field }) => (
          <SelectField
            label={t("menus.form.parentId")}
            placeholder={t("menus.form.noParent")}
            options={parentOptions}
            value={field.value}
            onChange={(val) => field.onChange(val)}
            onClear={() => field.onChange(null)}
            error={errors.parentId?.message}
          />
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="menu-page-code"
          label={t("menus.form.pageCode")}
          dir="ltr"
          inputMode="numeric"
          error={errors.pageCode?.message}
          {...register("pageCode")}
        />
        <FormField
          id="menu-version"
          label={t("menus.form.version")}
          dir="ltr"
          error={errors.version?.message}
          {...register("version")}
        />
        <FormField
          id="menu-controller"
          label={t("menus.form.controllerName")}
          dir="ltr"
          error={errors.controllerName?.message}
          {...register("controllerName")}
        />
        <FormField
          id="menu-action"
          label={t("menus.form.actionName")}
          dir="ltr"
          error={errors.actionName?.message}
          {...register("actionName")}
        />
        <FormField
          id="menu-link"
          label={t("menus.form.link")}
          dir="ltr"
          error={errors.link?.message}
          {...register("link")}
        />
        <FormField
          id="menu-path"
          label={t("menus.form.path")}
          dir="ltr"
          error={errors.path?.message}
          {...register("path")}
        />
        <FormField
          id="menu-icon"
          label={t("menus.form.icon")}
          dir="ltr"
          error={errors.icon?.message}
          {...register("icon")}
        />
        <FormField
          id="menu-css"
          label={t("menus.form.cssClass")}
          dir="ltr"
          error={errors.cssClass?.message}
          {...register("cssClass")}
        />
      </div>

      <div className="flex flex-wrap gap-6 pt-1">
        <Controller
          control={control}
          name="showMenu"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={field.value}
                onCheckedChange={(next) => field.onChange(Boolean(next))}
              />
              <span>{t("menus.form.showMenu")}</span>
            </label>
          )}
        />
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox
                checked={field.value}
                onCheckedChange={(next) => field.onChange(Boolean(next))}
              />
              <span>{t("menus.form.isActive")}</span>
            </label>
          )}
        />
      </div>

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
