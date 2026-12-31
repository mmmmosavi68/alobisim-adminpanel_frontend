import { Loader2, Trash2, UserRoundX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { usePermission } from "@/features/permissions/use-permission";
import { useI18n } from "@/lib/i18n/i18n-context";
import { bulkDeactivateUsers, bulkDeleteUsers } from "@/services/users.service";

type Props = {
  selectedIds: string[];
  onClearSelection: () => void;
  onCompleted: () => void;
};

type BulkAction = "deactivate" | "delete" | null;

export function UserBulkActions({
  selectedIds,
  onClearSelection,
  onCompleted,
}: Props) {
  const { t, formatNumber } = useI18n();
  const [confirmAction, setConfirmAction] = useState<BulkAction>(null);
  const [pending, setPending] = useState(false);

  const canDeactivate = usePermission("UserManagement", "BulkDeactivate").allowed;
  const canDelete = usePermission("UserManagement", "BulkDelete").allowed;

  if ((!canDeactivate && !canDelete) || selectedIds.length === 0) return null;

  async function executeBulkAction() {
    if (!confirmAction || selectedIds.length === 0) return;
    setPending(true);
    try {
      const count = selectedIds.length;
      if (confirmAction === "deactivate") {
        await bulkDeactivateUsers(selectedIds);
        toast.success(t("users.toast.bulkDeactivated", { count: formatNumber(count) }));
      } else {
        await bulkDeleteUsers(selectedIds);
        toast.success(t("users.toast.bulkDeleted", { count: formatNumber(count) }));
      }
      setConfirmAction(null);
      onClearSelection();
      onCompleted();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="px-1 text-xs font-medium text-muted-foreground">
        {t("users.bulk.selected", { count: formatNumber(selectedIds.length) })}
      </span>

      {canDeactivate ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => setConfirmAction("deactivate")}
        >
          {pending && confirmAction === "deactivate" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <UserRoundX className="size-3.5" aria-hidden />
          )}
          {t("users.bulk.deactivate")}
        </Button>
      ) : null}

      {canDelete ? (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={pending}
          onClick={() => setConfirmAction("delete")}
        >
          {pending && confirmAction === "delete" ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Trash2 className="size-3.5" aria-hidden />
          )}
          {t("users.bulk.delete")}
        </Button>
      ) : null}

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(next) => {
          if (!next && !pending) setConfirmAction(null);
        }}
        title={
          confirmAction === "delete"
            ? t("users.bulk.deleteTitle")
            : t("users.bulk.deactivateTitle")
        }
        description={
          confirmAction === "delete"
            ? t("users.bulk.deleteDescription", { count: formatNumber(selectedIds.length) })
            : t("users.bulk.deactivateDescription", { count: formatNumber(selectedIds.length) })
        }
        confirmLabel={
          confirmAction === "delete"
            ? t("users.bulk.deleteConfirm")
            : t("users.bulk.deactivateConfirm")
        }
        onConfirm={executeBulkAction}
      />
    </div>
  );
}
