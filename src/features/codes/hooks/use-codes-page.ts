import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useApiError } from "@/hooks/use-api-error";
import { useRemoteData } from "@/hooks/use-remote-data";
import { CODE_GROUP_SUB_CODE, CODE_ROOT } from "@/lib/constants/codes";
import { useI18n } from "@/lib/i18n/i18n-context";
import { deleteCode, listAllCodes } from "@/services/codes.service";
import type { CodeDto } from "@/types/codes";

export function useCodesPage() {
  const { t } = useI18n();
  const { notifyError } = useApiError();

  const { data, loading, failed, error, reload } = useRemoteData("codes-all", listAllCodes);

  const codes = useMemo(() => data ?? [], [data]);

  const root = useMemo(
    () =>
      codes.find(
        (c) =>
          c.parentId == null &&
          c.primaryCode === CODE_ROOT.primaryCode &&
          c.subCode === CODE_ROOT.subCode,
      ),
    [codes],
  );

  const groups = useMemo(
    () =>
      root
        ? codes
            .filter((c) => c.parentId === root.id && c.subCode === CODE_GROUP_SUB_CODE)
            .sort((a, b) => (a.primaryCode ?? 0) - (b.primaryCode ?? 0))
        : [],
    [codes, root],
  );

  const [pickedGroupId, setPickedGroupId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<CodeDto | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CodeDto | null>(null);

  const selectedGroup = groups.find((g) => g.id === pickedGroupId) ?? groups[0] ?? null;

  const items = useMemo(
    () =>
      selectedGroup
        ? codes
            .filter((c) => c.parentId === selectedGroup.id && c.subCode !== CODE_GROUP_SUB_CODE)
            .sort((a, b) => (a.subCode ?? 0) - (b.subCode ?? 0))
        : [],
    [codes, selectedGroup],
  );

  function openForm(code: CodeDto | null, parentId: number | null) {
    setEditingCode(code);
    setDefaultParentId(parentId);
    setFormOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteCode(deleteTarget.id);
      toast.success(
        deleteTarget.subCode === CODE_GROUP_SUB_CODE
          ? t("codes.toast.groupDeleted")
          : t("codes.toast.itemDeleted"),
      );
      setDeleteTarget(null);
      reload();
    } catch (err) {
      notifyError(err);
    }
  }

  return {
    loading,
    failed,
    error,
    reload,
    root,
    groups,
    items,
    selectedGroup,
    selectGroup: setPickedGroupId,
    formOpen,
    setFormOpen,
    editingCode,
    defaultParentId,
    deleteTarget,
    setDeleteTarget,
    createGroup: () => root && openForm(null, root.id),
    createItem: () => selectedGroup && openForm(null, selectedGroup.id),
    edit: (code: CodeDto) => openForm(code, code.parentId ?? null),
    confirmDelete,
  };
}
