import { useCallback } from "react";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useI18n } from "@/lib/i18n/i18n-context";

export function useApiError() {
  const { t } = useI18n();

  const errorText = useCallback(
    (error: unknown) => getApiErrorMessage(error, t("common.operationFailed")),
    [t],
  );

  const notifyError = useCallback(
    (error: unknown) => {
      toast.error(errorText(error));
    },
    [errorText],
  );

  return { errorText, notifyError };
}
