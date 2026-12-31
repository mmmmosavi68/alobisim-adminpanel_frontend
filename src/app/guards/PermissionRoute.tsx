import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissionContext } from "@/features/permissions/permission-provider";
import { usePermission } from "@/features/permissions/use-permission";
import { ForbiddenPage } from "@/features/errors/pages/ForbiddenPage";

type PermissionRouteProps = {
  controller: string;
  action: string;
  children: ReactNode;
};

/**
 * Guards a route by checking the current user's backend menu permissions (/api/v1/permissions/me).
 * If permissions failed to load, allows rendering so the backend MenuAuthorizationMiddleware
 * still enforces access and surfaces any 403 cleanly.
 */
export function PermissionRoute({ controller, action, children }: PermissionRouteProps) {
  const { loading, failed } = usePermissionContext();
  const { allowed } = usePermission(controller, action);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!failed && !allowed) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}
