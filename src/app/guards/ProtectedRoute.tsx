import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { useAuth } from "@/features/auth/auth-context";

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="grid min-h-dvh place-items-center bg-background">
        <Loader2 className="size-7 animate-spin text-primary" aria-label="Loading" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    const returnUrl = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />;
  }

  return (
    <DashboardShell>
      <Outlet />
    </DashboardShell>
  );
}
