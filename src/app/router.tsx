import { Navigate, Route, Routes } from "react-router-dom";
import { PermissionRoute } from "@/app/guards/PermissionRoute";
import { ProtectedRoute } from "@/app/guards/ProtectedRoute";
import { ArticlesPage } from "@/features/articles/pages/ArticlesPage";
import { AuditLogsPage } from "@/features/audit-logs/pages/AuditLogsPage";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { BannersPage } from "@/features/banners/pages/BannersPage";
import { BrandsPage } from "@/features/brands/pages/BrandsPage";
import { CategoriesPage } from "@/features/categories/pages/CategoriesPage";
import { CodesPage } from "@/features/codes/pages/CodesPage";
import { CouponsPage } from "@/features/coupons/pages/CouponsPage";
import { CustomersPage } from "@/features/customers/pages/CustomersPage";
import { DashboardPage } from "@/features/dashboard/pages/DashboardPage";
import { ApiTestPage } from "@/features/diagnostics/pages/ApiTestPage";
import { ForbiddenPage } from "@/features/errors/pages/ForbiddenPage";
import { NotFoundPage } from "@/features/errors/pages/NotFoundPage";
import { FaqsPage } from "@/features/faqs/pages/FaqsPage";
import { FeaturedPage } from "@/features/featured/pages/FeaturedPage";
import { GroupsPage } from "@/features/groups/pages/GroupsPage";
import { InventoryPage } from "@/features/inventory/pages/InventoryPage";
import { MediaPage } from "@/features/media/pages/MediaPage";
import { MenusPage } from "@/features/menus/pages/MenusPage";
import { NewsletterPage } from "@/features/newsletter/pages/NewsletterPage";
import { NotificationsPage } from "@/features/notifications/pages/NotificationsPage";
import { OrdersPage } from "@/features/orders/pages/OrdersPage";
import { PaymentsPage } from "@/features/payments/pages/PaymentsPage";
import { ProductsPage } from "@/features/products/pages/ProductsPage";
import { PromotionsPage } from "@/features/promotions/pages/PromotionsPage";
import { ReportsPage } from "@/features/reports/pages/ReportsPage";
import { RequestsPage } from "@/features/requests/pages/RequestsPage";
import { ReviewsPage } from "@/features/reviews/pages/ReviewsPage";
import { RolesPage } from "@/features/roles/pages/RolesPage";
import { SessionsPage } from "@/features/sessions/pages/SessionsPage";
import { ShippingPage } from "@/features/shipping/pages/ShippingPage";
import { SpecificationsPage } from "@/features/specifications/pages/SpecificationsPage";
import { StoreSettingsPage } from "@/features/store-settings/pages/StoreSettingsPage";
import { SupportPage } from "@/features/support/pages/SupportPage";
import { UsersPage } from "@/features/users/pages/UsersPage";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Users, Roles, Groups, Menus & System */}
        <Route
          path="/users"
          element={
            <PermissionRoute controller="Users" action="Get">
              <UsersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/roles"
          element={
            <PermissionRoute controller="Roles" action="GetAll">
              <RolesPage />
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
        <Route path="/sessions" element={<SessionsPage />} />
        <Route path="/api-test" element={<ApiTestPage />} />

        {/* Catalog & Media */}
        <Route
          path="/products"
          element={
            <PermissionRoute controller="AdminProducts" action="Get">
              <ProductsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/specifications"
          element={
            <PermissionRoute controller="AdminSpecifications" action="GetAttributes">
              <SpecificationsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/reviews"
          element={
            <PermissionRoute controller="AdminReviews" action="Get">
              <ReviewsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/media"
          element={
            <PermissionRoute controller="AdminMedia" action="Upload">
              <MediaPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/categories"
          element={
            <PermissionRoute controller="AdminCategories" action="Get">
              <CategoriesPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/brands"
          element={
            <PermissionRoute controller="AdminBrands" action="Get">
              <BrandsPage />
            </PermissionRoute>
          }
        />

        {/* Inventory, Discounts, Orders, Payments & Shipping */}
        <Route
          path="/inventory"
          element={
            <PermissionRoute controller="AdminInventory" action="Get">
              <InventoryPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/coupons"
          element={
            <PermissionRoute controller="AdminCoupons" action="Get">
              <CouponsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/promotions"
          element={
            <PermissionRoute
              anyOf={[
                { controller: "AdminPromotions", action: "GetPromotions" },
                { controller: "AdminPromotions", action: "GetDiscounts" },
              ]}
            >
              <PromotionsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <PermissionRoute controller="AdminOrders" action="Get">
              <OrdersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <PermissionRoute controller="AdminPayments" action="Get">
              <PaymentsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/shipping"
          element={
            <PermissionRoute controller="AdminShipping" action="GetMethods">
              <ShippingPage />
            </PermissionRoute>
          }
        />

        {/* Customers, Support & Notifications */}
        <Route
          path="/customers"
          element={
            <PermissionRoute controller="AdminCustomers" action="Get">
              <CustomersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/support"
          element={
            <PermissionRoute controller="AdminSupport" action="GetTickets">
              <SupportPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <PermissionRoute controller="AdminNotifications" action="Send">
              <NotificationsPage />
            </PermissionRoute>
          }
        />

        {/* Content, Engagement & Settings */}
        <Route
          path="/articles"
          element={
            <PermissionRoute controller="AdminArticles" action="Get">
              <ArticlesPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/newsletter"
          element={
            <PermissionRoute controller="AdminNewsletter" action="Get">
              <NewsletterPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/banners"
          element={
            <PermissionRoute
              anyOf={[
                { controller: "AdminBanners", action: "GetBanners" },
                { controller: "AdminBanners", action: "GetSliders" },
              ]}
            >
              <BannersPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/featured"
          element={
            <PermissionRoute
              anyOf={[
                { controller: "AdminFeatured", action: "SetCategory" },
                { controller: "AdminFeatured", action: "SetBrand" },
              ]}
            >
              <FeaturedPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <PermissionRoute controller="AdminCustomerRequests" action="Get">
              <RequestsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/faqs"
          element={
            <PermissionRoute controller="AdminFaqs" action="Get">
              <FaqsPage />
            </PermissionRoute>
          }
        />
        <Route
          path="/store-settings"
          element={
            <PermissionRoute controller="AdminStoreSettings" action="Get">
              <StoreSettingsPage />
            </PermissionRoute>
          }
        />

        {/* Reports */}
        <Route
          path="/reports"
          element={
            <PermissionRoute
              anyOf={[
                { controller: "AdminReports", action: "GetSalesChart" },
                { controller: "AdminReports", action: "GetSalesOverview" },
                { controller: "AdminReports", action: "GetOrderStatistics" },
              ]}
            >
              <ReportsPage />
            </PermissionRoute>
          }
        />

        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
