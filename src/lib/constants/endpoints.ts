/**
 * Centralized, traceable registry of all backend API v1 endpoints.
 * Verified directly against AloBisim.Api/Controllers/v1/.
 */
export const API_ENDPOINTS = {
  adminAuth: {
    config: "/api/v1/admin/auth/config",
    captcha: "/api/v1/admin/auth/captcha",
    otpRequest: "/api/v1/admin/auth/otp/request",
    otpVerify: "/api/v1/admin/auth/otp/verify",
    login: "/api/v1/admin/auth/login",
    loginVerify: "/api/v1/admin/auth/login/verify",
    loginResend: "/api/v1/admin/auth/login/resend",
    refresh: "/api/v1/admin/auth/refresh",
    me: "/api/v1/admin/auth/me",
    logout: "/api/v1/admin/auth/logout",
    logoutAll: "/api/v1/admin/auth/logout-all",
    sessions: "/api/v1/admin/auth/sessions",
    revokeSession: (id: string) => `/api/v1/admin/auth/sessions/${id}`,
  },
  permissions: {
    me: "/api/v1/permissions/me",
  },
  roles: {
    active: "/api/v1/roles",
    manage: "/api/v1/roles/manage",
    create: "/api/v1/roles",
    byId: (id: number) => `/api/v1/roles/${id}`,
    status: (id: number) => `/api/v1/roles/${id}/status`,
    permissions: (id: number) => `/api/v1/roles/${id}/permissions`,
  },
  users: {
    base: "/api/v1/users",
    byId: (id: string) => `/api/v1/users/${id}`,
  },
  userManagement: {
    availableMenus: "/api/v1/usermanagement/available-menus",
    menuAccess: (id: string) => `/api/v1/usermanagement/${id}/menu-access`,
    bulkDeactivate: "/api/v1/usermanagement/bulk/deactivate",
    bulkDelete: "/api/v1/usermanagement/bulk",
  },
  groups: {
    base: "/api/v1/groups",
    byId: (id: string) => `/api/v1/groups/${id}`,
    users: (id: string) => `/api/v1/groups/${id}/users`,
    userById: (id: string, userId: string) => `/api/v1/groups/${id}/users/${userId}`,
    usersBulk: (id: string) => `/api/v1/groups/${id}/users/bulk`,
    availableMenus: "/api/v1/groups/available-menus",
    menuAccess: (id: string) => `/api/v1/groups/${id}/menu-access`,
  },
  menus: {
    base: "/api/v1/menus",
    byId: (id: string) => `/api/v1/menus/${id}`,
  },
  codes: {
    base: "/api/v1/codes",
    byId: (id: number) => `/api/v1/codes/${id}`,
    groups: "/api/v1/codes/groups",
    groupItems: (primaryCode: number) => `/api/v1/codes/groups/${primaryCode}/items`,
    managementGroups: "/api/v1/codes/management/groups",
    managementItems: (groupId: number) => `/api/v1/codes/management/groups/${groupId}/items`,
  },
  auditLogs: {
    search: "/api/v1/auditlogs",
  },
  adminSessions: {
    administrators: "/api/v1/admin/sessions",
    revokeAdministrator: (userId: string, sessionId: string) =>
      `/api/v1/admin/sessions/${userId}/${sessionId}`,
    customer: (customerId: string) => `/api/v1/admin/sessions/customers/${customerId}`,
    revokeCustomer: (customerId: string, sessionId: string) =>
      `/api/v1/admin/sessions/customers/${customerId}/${sessionId}`,
  },
  products: {
    base: "/api/v1/admin/products",
    byId: (id: string) => `/api/v1/admin/products/${id}`,
    variants: (productId: string) => `/api/v1/admin/products/${productId}/variants`,
    variantById: (productId: string, variantId: string) =>
      `/api/v1/admin/products/${productId}/variants/${variantId}`,
    specifications: (productId: string) => `/api/v1/admin/products/${productId}/specifications`,
    publicSpecifications: (productId: string) =>
      `/api/v1/productspecifications/products/${productId}`,
  },
  categories: {
    base: "/api/v1/admin/categories",
    tree: "/api/v1/admin/categories/tree",
    byId: (id: string) => `/api/v1/admin/categories/${id}`,
    attributes: (id: string) => `/api/v1/admin/categories/${id}/attributes`,
    publicAttributes: (id: string) => `/api/v1/categories/${id}/attributes`,
  },
  brands: {
    base: "/api/v1/admin/brands",
    byId: (id: string) => `/api/v1/admin/brands/${id}`,
  },
  specifications: {
    attributes: "/api/v1/admin/specifications/attributes",
    attributeById: (id: string) => `/api/v1/admin/specifications/attributes/${id}`,
  },
  reviews: {
    base: "/api/v1/admin/reviews",
    moderate: (id: string) => `/api/v1/admin/reviews/${id}/moderate`,
  },
  media: {
    upload: "/api/v1/admin/media/upload",
    delete: "/api/v1/admin/media",
  },
  inventory: {
    base: "/api/v1/admin/inventory",
    adjust: "/api/v1/admin/inventory/adjust",
    transactions: "/api/v1/admin/inventory/transactions",
    releaseExpired: "/api/v1/admin/inventory/release-expired",
  },
  coupons: {
    base: "/api/v1/admin/coupons",
    byId: (id: string) => `/api/v1/admin/coupons/${id}`,
  },
  promotions: {
    base: "/api/v1/admin/promotions",
    byId: (id: string) => `/api/v1/admin/promotions/${id}`,
    discounts: "/api/v1/admin/promotions/discounts",
    discountById: (id: string) => `/api/v1/admin/promotions/discounts/${id}`,
  },
  orders: {
    base: "/api/v1/admin/orders",
    byId: (id: string) => `/api/v1/admin/orders/${id}`,
    status: (id: string) => `/api/v1/admin/orders/${id}/status`,
  },
  payments: {
    base: "/api/v1/admin/payments",
    refund: (id: string) => `/api/v1/admin/payments/${id}/refund`,
  },
  shipping: {
    methods: "/api/v1/admin/shipping/methods",
    methodById: (id: string) => `/api/v1/admin/shipping/methods/${id}`,
    orderShipments: (orderId: string) => `/api/v1/admin/shipping/orders/${orderId}/shipments`,
    shipments: "/api/v1/admin/shipping/shipments",
    shipmentById: (shipmentId: string) => `/api/v1/admin/shipping/shipments/${shipmentId}`,
  },
  customers: {
    base: "/api/v1/admin/customers",
    byId: (id: string) => `/api/v1/admin/customers/${id}`,
    addresses: (id: string) => `/api/v1/admin/customers/${id}/addresses`,
    orders: (id: string) => `/api/v1/admin/customers/${id}/orders`,
    status: (id: string) => `/api/v1/admin/customers/${id}/status`,
  },
  support: {
    tickets: "/api/v1/admin/support/tickets",
    ticketById: (id: string) => `/api/v1/admin/support/tickets/${id}`,
    reply: (id: string) => `/api/v1/admin/support/tickets/${id}/messages`,
    status: (id: string) => `/api/v1/admin/support/tickets/${id}/status`,
  },
  notifications: {
    send: "/api/v1/admin/notifications",
  },
  articles: {
    base: "/api/v1/admin/articles",
    byId: (id: string) => `/api/v1/admin/articles/${id}`,
    categoriesPublic: "/api/v1/articles/categories",
    categories: "/api/v1/admin/articles/categories",
    categoryById: (id: string) => `/api/v1/admin/articles/categories/${id}`,
  },
  newsletter: {
    base: "/api/v1/admin/newsletter",
    byId: (id: string) => `/api/v1/admin/newsletter/${id}`,
  },
  banners: {
    base: "/api/v1/admin/banners",
    byId: (id: string) => `/api/v1/admin/banners/${id}`,
    sliders: "/api/v1/admin/banners/sliders",
    sliderById: (id: string) => `/api/v1/admin/banners/sliders/${id}`,
  },
  featured: {
    category: (id: string) => `/api/v1/admin/featured/categories/${id}`,
    brand: (id: string) => `/api/v1/admin/featured/brands/${id}`,
    storefrontHome: "/api/v1/storefront/home",
  },
  requests: {
    base: "/api/v1/admin/requests",
    byId: (id: string) => `/api/v1/admin/requests/${id}`,
  },
  faqs: {
    base: "/api/v1/admin/faqs",
    byId: (id: string) => `/api/v1/admin/faqs/${id}`,
  },
  storeSettings: {
    base: "/api/v1/admin/store-settings",
    contact: "/api/v1/admin/store-settings/contact",
    publicContact: "/api/v1/storesettings/contact",
    policies: "/api/v1/admin/store-settings/policies",
    policyById: (id?: string) =>
      id ? `/api/v1/admin/store-settings/policies/${id}` : "/api/v1/admin/store-settings/policies",
  },
  reports: {
    salesOverview: "/api/v1/admin/reports/sales-overview",
    salesChart: "/api/v1/admin/reports/sales-chart",
    orders: "/api/v1/admin/reports/orders",
    bestSellers: "/api/v1/admin/reports/best-sellers",
    lowStock: "/api/v1/admin/reports/low-stock",
    customers: "/api/v1/admin/reports/customers",
    payments: "/api/v1/admin/reports/payments",
  },
} as const;
