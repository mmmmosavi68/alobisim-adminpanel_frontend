import { Navigate, Route, Routes } from "react-router-dom";
import { PermissionRoute } from "@/app/guards/PermissionRoute";
import { ProtectedRoute } from "@/app/guards/ProtectedRoute";
import { AuditLogsPage } from "@/features/audit-logs/pages/AuditLogsPage";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { CodesPage } from "@/features/codes/pages/CodesPage";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { ApiTestPage } from "@/features/diagnostics/pages/ApiTestPage";
import { ForbiddenPage } from "@/features/errors/pages/ForbiddenPage";
import { NotFoundPage } from "@/features/errors/pages/NotFoundPage";
import { GroupsPage } from "@/features/groups/pages/GroupsPage";
import { MenusPage } from "@/features/menus/pages/MenusPage";
import { RolesPage } from "@/features/roles/pages/RolesPage";
import { SessionsPage } from "@/features/sessions/pages/SessionsPage";
import { UsersPage } from "@/features/users/pages/UsersPage";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route
          path="/users"
          element={
            <PermissionRoute controller="Users" action="Get">
              <UsersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/groups"
          element={
            <PermissionRoute controller="Groups" action="Get">
              <GroupsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/menus"
          element={
            <PermissionRoute controller="Menus" action="Get">
              <MenusPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/codes"
          element={
            <PermissionRoute controller="Codes" action="GetAll">
              <CodesPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/audit-logs"
          element={
            <PermissionRoute controller="AuditLogs" action="Search">
              <AuditLogsPage />
            </PermissionRoute>
          }
        />

        {/* Routes marked [SkipMenuPermission] on the ASP.NET Core backend */}
        <Route path="/roles" element={<RolesPage />} />
        <Route path="/sessions" element={<SessionsPage />} />
        <Route path="/api-test" element={<ApiTestPage />} />

        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
