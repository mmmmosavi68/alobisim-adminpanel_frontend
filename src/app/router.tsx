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
import { StoreManagementPage } from "@/features/store/pages/StoreManagementPage";
import { ContentManagementPage } from "@/features/store/pages/ContentManagementPage";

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

        <Route path="/products" element={<PermissionRoute controller="AdminProducts" action="Get"><StoreManagementPage kind="products" /></PermissionRoute>} />
        <Route path="/categories" element={<PermissionRoute controller="AdminCategories" action="Get"><StoreManagementPage kind="categories" /></PermissionRoute>} />
        <Route path="/brands" element={<PermissionRoute controller="AdminBrands" action="Get"><StoreManagementPage kind="brands" /></PermissionRoute>} />
        <Route path="/orders" element={<PermissionRoute controller="AdminOrders" action="Get"><StoreManagementPage kind="orders" /></PermissionRoute>} />
        <Route path="/inventory" element={<PermissionRoute controller="AdminInventory" action="Get"><StoreManagementPage kind="inventory" /></PermissionRoute>} />
        <Route path="/store-settings" element={<PermissionRoute controller="AdminStoreSettings" action="Get"><ContentManagementPage kind="store-settings" /></PermissionRoute>} />
        <Route path="/specifications" element={<PermissionRoute controller="AdminSpecifications" action="GetAttributes"><StoreManagementPage kind="specifications" /></PermissionRoute>} />
        <Route path="/payments" element={<PermissionRoute controller="AdminPayments" action="Get"><StoreManagementPage kind="payments" /></PermissionRoute>} />
        <Route path="/shipping" element={<PermissionRoute controller="AdminShipping" action="GetMethods"><StoreManagementPage kind="shipping" /></PermissionRoute>} />
        <Route path="/coupons" element={<PermissionRoute controller="AdminCoupons" action="Get"><StoreManagementPage kind="coupons" /></PermissionRoute>} />
        <Route path="/promotions" element={<PermissionRoute controller="AdminPromotions" action="GetPromotions"><StoreManagementPage kind="promotions" /></PermissionRoute>} />
        <Route path="/customers" element={<PermissionRoute controller="AdminCustomers" action="Get"><StoreManagementPage kind="customers" /></PermissionRoute>} />
        <Route path="/reviews" element={<PermissionRoute controller="AdminReviews" action="Get"><StoreManagementPage kind="reviews" /></PermissionRoute>} />
        <Route path="/banners" element={<PermissionRoute controller="AdminBanners" action="GetBanners"><ContentManagementPage kind="banners" /></PermissionRoute>} />
        <Route path="/articles" element={<PermissionRoute controller="AdminArticles" action="Get"><ContentManagementPage kind="articles" /></PermissionRoute>} />
        <Route path="/reports" element={<PermissionRoute controller="AdminReports" action="GetSalesOverview"><StoreManagementPage kind="reports" /></PermissionRoute>} />
        <Route path="/support" element={<PermissionRoute controller="AdminSupport" action="GetTickets"><StoreManagementPage kind="support" /></PermissionRoute>} />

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
