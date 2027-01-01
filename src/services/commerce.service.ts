import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/constants/endpoints";
import type { PagedResult } from "@/types/api";
import type {
  BestSellingProductDto,
  CouponDto,
  CreateCouponDto,
  CreateDiscountDto,
  CreatePromotionDto,
  CreateShipmentDto,
  CreateShippingMethodDto,
  CustomerAddressDto,
  CustomerProfileDto,
  CustomerStatisticsDto,
  CustomerSummaryDto,
  DiscountDto,
  InventoryAdjustmentDto,
  InventoryDto,
  InventoryReportDto,
  InventoryTransactionDto,
  NotificationInput,
  OrderDetailsDto,
  OrderDto,
  OrderPaymentStatus,
  OrderStatisticsDto,
  OrderStatus,
  PaymentAdminDto,
  PaymentStatisticsDto,
  PaymentStatus,
  PromotionDto,
  RefundRequestDto,
  RefundResultDto,
  SalesChartDto,
  SalesOverviewDto,
  SentDto,
  ShipmentDto,
  ShippingMethodDto,
  TicketDetailsDto,
  TicketDto,
  TicketMessageDto,
  TicketPriority,
  TicketStatus,
  UpdateOrderStatusDto,
  UpdateShipmentDto,
} from "@/types/ecommerce";

// ─── Inventory ───────────────────────────────────────────────────────────────

export function listInventory(
  query: { lowStockOnly?: boolean; search?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<InventoryDto>>(API_ENDPOINTS.inventory.base, {
    query: {
      lowStockOnly: query.lowStockOnly ?? false,
      search: query.search,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function adjustInventory(dto: InventoryAdjustmentDto) {
  return apiRequest<InventoryDto>(API_ENDPOINTS.inventory.adjust, {
    method: "POST",
    body: dto,
  });
}

export function listInventoryTransactions(
  query: { inventoryId?: string; productId?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<InventoryTransactionDto>>(API_ENDPOINTS.inventory.transactions, {
    query: {
      inventoryId: query.inventoryId,
      productId: query.productId,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function releaseExpiredReservations() {
  return apiRequest<{ releasedOrdersCount: number }>(API_ENDPOINTS.inventory.releaseExpired, {
    method: "POST",
  });
}

// ─── Coupons ─────────────────────────────────────────────────────────────────

export function listCoupons(
  query: { search?: string; activeOnly?: boolean; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<CouponDto>>(API_ENDPOINTS.coupons.base, {
    query: {
      search: query.search,
      activeOnly: query.activeOnly,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function getCouponById(id: string, signal?: AbortSignal) {
  return apiRequest<CouponDto>(API_ENDPOINTS.coupons.byId(id), { signal });
}

export function createCoupon(dto: CreateCouponDto) {
  return apiRequest<CouponDto>(API_ENDPOINTS.coupons.base, {
    method: "POST",
    body: dto,
  });
}

export function updateCoupon(id: string, dto: CreateCouponDto) {
  return apiRequest<CouponDto>(API_ENDPOINTS.coupons.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteCoupon(id: string) {
  return apiRequest<void>(API_ENDPOINTS.coupons.byId(id), {
    method: "DELETE",
  });
}

// ─── Discounts & Promotions ──────────────────────────────────────────────────

export function listDiscounts(
  query: { activeOnly?: boolean; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<DiscountDto>>(API_ENDPOINTS.promotions.discounts, {
    query: {
      activeOnly: query.activeOnly ?? false,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function createDiscount(dto: CreateDiscountDto) {
  return apiRequest<DiscountDto>(API_ENDPOINTS.promotions.discounts, {
    method: "POST",
    body: dto,
  });
}

export function updateDiscount(id: string, dto: CreateDiscountDto) {
  return apiRequest<DiscountDto>(API_ENDPOINTS.promotions.discountById(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteDiscount(id: string) {
  return apiRequest<void>(API_ENDPOINTS.promotions.discountById(id), {
    method: "DELETE",
  });
}

export function listPromotions(
  query: { activeOnly?: boolean; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<PromotionDto>>(API_ENDPOINTS.promotions.base, {
    query: {
      activeOnly: query.activeOnly ?? false,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function createPromotion(dto: CreatePromotionDto) {
  return apiRequest<PromotionDto>(API_ENDPOINTS.promotions.base, {
    method: "POST",
    body: dto,
  });
}

export function updatePromotion(id: string, dto: CreatePromotionDto) {
  return apiRequest<PromotionDto>(API_ENDPOINTS.promotions.byId(id), {
    method: "PUT",
    body: dto,
  });
}

export function deletePromotion(id: string) {
  return apiRequest<void>(API_ENDPOINTS.promotions.byId(id), {
    method: "DELETE",
  });
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export function listOrders(
  query: {
    pageNumber?: number;
    pageSize?: number;
    userId?: string;
    status?: OrderStatus;
    paymentStatus?: OrderPaymentStatus;
    search?: string;
    fromUtc?: string;
    toUtc?: string;
  } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<OrderDto>>(API_ENDPOINTS.orders.base, {
    query: {
      PageNumber: query.pageNumber ?? 1,
      PageSize: query.pageSize ?? 20,
      UserId: query.userId,
      Status: query.status,
      PaymentStatus: query.paymentStatus,
      Search: query.search,
      FromUtc: query.fromUtc,
      ToUtc: query.toUtc,
    },
    signal,
  });
}

export function getOrderById(id: string, signal?: AbortSignal) {
  return apiRequest<OrderDetailsDto>(API_ENDPOINTS.orders.byId(id), { signal });
}

export function updateOrderStatus(id: string, dto: UpdateOrderStatusDto) {
  return apiRequest<OrderDetailsDto>(API_ENDPOINTS.orders.status(id), {
    method: "PUT",
    body: dto,
  });
}

// ─── Payments ────────────────────────────────────────────────────────────────

export function listPayments(
  query: { status?: PaymentStatus; orderId?: string; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<PaymentAdminDto>>(API_ENDPOINTS.payments.base, {
    query: {
      status: query.status,
      orderId: query.orderId,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function refundPayment(id: string, dto: RefundRequestDto) {
  return apiRequest<RefundResultDto>(API_ENDPOINTS.payments.refund(id), {
    method: "POST",
    body: dto,
  });
}

// ─── Shipping ────────────────────────────────────────────────────────────────

export function listShippingMethods(signal?: AbortSignal) {
  return apiRequest<ShippingMethodDto[]>(API_ENDPOINTS.shipping.methods, { signal });
}

export function createShippingMethod(dto: CreateShippingMethodDto) {
  return apiRequest<ShippingMethodDto>(API_ENDPOINTS.shipping.methods, {
    method: "POST",
    body: dto,
  });
}

export function updateShippingMethod(id: string, dto: CreateShippingMethodDto) {
  return apiRequest<ShippingMethodDto>(API_ENDPOINTS.shipping.methodById(id), {
    method: "PUT",
    body: dto,
  });
}

export function deleteShippingMethod(id: string) {
  return apiRequest<void>(API_ENDPOINTS.shipping.methodById(id), {
    method: "DELETE",
  });
}

export function getOrderShipments(orderId: string, signal?: AbortSignal) {
  return apiRequest<ShipmentDto[]>(API_ENDPOINTS.shipping.orderShipments(orderId), { signal });
}

export function createShipment(dto: CreateShipmentDto) {
  return apiRequest<ShipmentDto>(API_ENDPOINTS.shipping.shipments, {
    method: "POST",
    body: dto,
  });
}

export function updateShipment(shipmentId: string, dto: UpdateShipmentDto) {
  return apiRequest<ShipmentDto>(API_ENDPOINTS.shipping.shipmentById(shipmentId), {
    method: "PUT",
    body: dto,
  });
}

// ─── Customers ───────────────────────────────────────────────────────────────

export function listCustomers(
  query: { search?: string; isActive?: boolean; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<CustomerSummaryDto>>(API_ENDPOINTS.customers.base, {
    query: {
      search: query.search,
      isActive: query.isActive,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function getCustomerById(id: string, signal?: AbortSignal) {
  return apiRequest<CustomerProfileDto>(API_ENDPOINTS.customers.byId(id), { signal });
}

export function getCustomerAddresses(id: string, signal?: AbortSignal) {
  return apiRequest<CustomerAddressDto[]>(API_ENDPOINTS.customers.addresses(id), { signal });
}

export function getCustomerOrders(
  id: string,
  query: { page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<OrderDto>>(API_ENDPOINTS.customers.orders(id), {
    query: { page: query.page ?? 1, pageSize: query.pageSize ?? 20 },
    signal,
  });
}

export function setCustomerStatus(id: string, isActive: boolean) {
  return apiRequest<void>(API_ENDPOINTS.customers.status(id), {
    method: "PUT",
    body: { isActive },
  });
}

// ─── Support & Notifications ─────────────────────────────────────────────────

export function listTickets(
  query: { status?: TicketStatus; priority?: TicketPriority; page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<TicketDto>>(API_ENDPOINTS.support.tickets, {
    query: {
      status: query.status,
      priority: query.priority,
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 20,
    },
    signal,
  });
}

export function getTicketDetails(id: string, signal?: AbortSignal) {
  return apiRequest<TicketDetailsDto>(API_ENDPOINTS.support.ticketById(id), { signal });
}

export function replyToTicket(id: string, message: string, attachmentUrl?: string | null) {
  return apiRequest<TicketMessageDto>(API_ENDPOINTS.support.reply(id), {
    method: "POST",
    body: { message, attachmentUrl: attachmentUrl || null },
  });
}

export function updateTicketStatus(id: string, status: TicketStatus) {
  return apiRequest<TicketDto>(API_ENDPOINTS.support.status(id), {
    method: "PUT",
    body: { status },
  });
}

export function sendCustomerNotification(input: NotificationInput) {
  return apiRequest<SentDto>(API_ENDPOINTS.notifications.send, {
    method: "POST",
    body: input,
  });
}

// ─── Reports ─────────────────────────────────────────────────────────────────

export function getSalesOverview(
  query: { fromUtc?: string; toUtc?: string } = {},
  signal?: AbortSignal,
) {
  return apiRequest<SalesOverviewDto>(API_ENDPOINTS.reports.salesOverview, {
    query,
    signal,
  });
}

export function getSalesChart(
  query: { fromUtc?: string; toUtc?: string } = {},
  signal?: AbortSignal,
) {
  return apiRequest<SalesChartDto[]>(API_ENDPOINTS.reports.salesChart, {
    query,
    signal,
  });
}

export function getOrderStatistics(
  query: { fromUtc?: string; toUtc?: string } = {},
  signal?: AbortSignal,
) {
  return apiRequest<OrderStatisticsDto>(API_ENDPOINTS.reports.orders, {
    query,
    signal,
  });
}

export function getBestSellers(
  query: { fromUtc?: string; toUtc?: string; topCount?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<BestSellingProductDto[]>(API_ENDPOINTS.reports.bestSellers, {
    query: {
      fromUtc: query.fromUtc,
      toUtc: query.toUtc,
      topCount: query.topCount ?? 10,
    },
    signal,
  });
}

export function getLowStockReport(
  query: { page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PagedResult<InventoryReportDto>>(API_ENDPOINTS.reports.lowStock, {
    query: { page: query.page ?? 1, pageSize: query.pageSize ?? 20 },
    signal,
  });
}

export function getCustomerStatistics(
  query: { fromUtc?: string; toUtc?: string } = {},
  signal?: AbortSignal,
) {
  return apiRequest<CustomerStatisticsDto>(API_ENDPOINTS.reports.customers, {
    query,
    signal,
  });
}

export function getPaymentStatistics(
  query: { fromUtc?: string; toUtc?: string } = {},
  signal?: AbortSignal,
) {
  return apiRequest<PaymentStatisticsDto>(API_ENDPOINTS.reports.payments, {
    query,
    signal,
  });
}
