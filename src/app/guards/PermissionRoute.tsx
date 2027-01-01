import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/data-states";
import { ForbiddenPage } from "@/features/errors/pages/ForbiddenPage";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { hasAny, type Requirement } from "@/features/permissions/access";

type PermissionTarget = Requirement;

type PermissionRouteProps = (
  | (PermissionTarget & { anyOf?: never })
  | { controller?: never; action?: never; anyOf: ReadonlyArray<PermissionTarget> }
) & {
  children: ReactNode;
};

/**
 * Protects a route using permissions returned by the backend.
 * Fails closed if permissions cannot be loaded; the backend remains the
 * final authorization boundary for every protected API operation.
 */
export function PermissionRoute(props: PermissionRouteProps) {
  const { items, loading, failed, reload } = usePermissionContext();

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (failed) {
    return (
      <ErrorState
        title="دریافت مجوزهای دسترسی ناموفق بود"
        description="برای حفظ امنیت، تا دریافت مجوزها این صفحه نمایش داده نمی‌شود."
        onRetry={reload}
      />
    );
  }

  const targets: ReadonlyArray<PermissionTarget> = props.anyOf
    ? props.anyOf
    : [{ controller: props.controller, action: props.action }];

  return hasAny(items, targets) ? <>{props.children}</> : <ForbiddenPage />;
}
