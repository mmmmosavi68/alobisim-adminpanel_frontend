import {
  AttributeDataType,
  BannerPlacement,
  CustomerRequestStatus,
  CustomerRequestType,
  DiscountTargetType,
  DiscountType,
  InventoryTransactionType,
  OrderPaymentStatus,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
  RefundStatus,
  ReviewStatus,
  ShipmentStatus,
  TicketPriority,
  TicketStatus,
} from "@/types/ecommerce";

export type BadgeTone = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info";

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  [OrderStatus.Pending]: { label: "در انتظار بررسی", tone: "warning" },
  [OrderStatus.AwaitingPayment]: { label: "در انتظار پرداخت", tone: "warning" },
  [OrderStatus.Paid]: { label: "پرداخت شده", tone: "info" },
  [OrderStatus.Processing]: { label: "در حال پردازش", tone: "info" },
  [OrderStatus.PreparingShipment]: { label: "آماده‌سازی ارسال", tone: "info" },
  [OrderStatus.Shipped]: { label: "ارسال شده", tone: "default" },
  [OrderStatus.Delivered]: { label: "تحویل شده", tone: "success" },
  [OrderStatus.Cancelled]: { label: "لغو شده", tone: "destructive" },
  [OrderStatus.Refunded]: { label: "مسترد شده", tone: "secondary" },
  [OrderStatus.PartiallyRefunded]: { label: "استرداد جزئی", tone: "warning" },
};

/**
 * Authoritative order state transition matrix matching AloBisim.Services.Implementations.Orders.OrderService.
 */
export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.Pending]: [OrderStatus.AwaitingPayment, OrderStatus.Paid, OrderStatus.Cancelled],
  [OrderStatus.AwaitingPayment]: [OrderStatus.Paid, OrderStatus.Cancelled],
  [OrderStatus.Paid]: [
    OrderStatus.Processing,
    OrderStatus.PreparingShipment,
    OrderStatus.Cancelled,
    OrderStatus.Refunded,
    OrderStatus.PartiallyRefunded,
  ],
  [OrderStatus.Processing]: [
    OrderStatus.PreparingShipment,
    OrderStatus.Shipped,
    OrderStatus.Cancelled,
    OrderStatus.Refunded,
    OrderStatus.PartiallyRefunded,
  ],
  [OrderStatus.PreparingShipment]: [OrderStatus.Shipped, OrderStatus.Cancelled, OrderStatus.Refunded],
  [OrderStatus.Shipped]: [OrderStatus.Delivered, OrderStatus.Refunded, OrderStatus.PartiallyRefunded],
  [OrderStatus.Delivered]: [OrderStatus.Refunded, OrderStatus.PartiallyRefunded],
  [OrderStatus.Cancelled]: [],
  [OrderStatus.Refunded]: [],
  [OrderStatus.PartiallyRefunded]: [OrderStatus.Refunded],
};

export const ORDER_PAYMENT_STATUS_META: Record<OrderPaymentStatus, { label: string; tone: BadgeTone }> = {
  [OrderPaymentStatus.Unpaid]: { label: "پرداخت نشده", tone: "warning" },
  [OrderPaymentStatus.Pending]: { label: "در انتظار تأیید", tone: "warning" },
  [OrderPaymentStatus.Paid]: { label: "پرداخت شده", tone: "success" },
  [OrderPaymentStatus.Failed]: { label: "ناموفق", tone: "destructive" },
  [OrderPaymentStatus.Refunded]: { label: "مسترد شده", tone: "secondary" },
  [OrderPaymentStatus.PartiallyRefunded]: { label: "استرداد جزئی", tone: "info" },
  [OrderPaymentStatus.Cancelled]: { label: "لغو شده", tone: "destructive" },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
  [PaymentStatus.Initiated]: { label: "ایجاد شده", tone: "secondary" },
  [PaymentStatus.Pending]: { label: "در جریان", tone: "warning" },
  [PaymentStatus.Succeeded]: { label: "موفق", tone: "success" },
  [PaymentStatus.Failed]: { label: "ناموفق", tone: "destructive" },
  [PaymentStatus.Cancelled]: { label: "لغو شده", tone: "destructive" },
  [PaymentStatus.Expired]: { label: "منقضی شده", tone: "secondary" },
  [PaymentStatus.Uncertain]: { label: "نامشخص", tone: "warning" },
  [PaymentStatus.Refunded]: { label: "مسترد شده", tone: "info" },
  [PaymentStatus.PartiallyRefunded]: { label: "استرداد جزئی", tone: "info" },
};

export const REFUND_STATUS_META: Record<RefundStatus, { label: string; tone: BadgeTone }> = {
  [RefundStatus.Pending]: { label: "در انتظار", tone: "warning" },
  [RefundStatus.Succeeded]: { label: "انجام شده", tone: "success" },
  [RefundStatus.Failed]: { label: "ناموفق", tone: "destructive" },
};

export const SHIPMENT_STATUS_META: Record<ShipmentStatus, { label: string; tone: BadgeTone }> = {
  [ShipmentStatus.Pending]: { label: "ثبت اولیه", tone: "secondary" },
  [ShipmentStatus.ReadyForPickup]: { label: "آماده تحویل به پیک", tone: "info" },
  [ShipmentStatus.PickedUp]: { label: "تحویل پیک شده", tone: "info" },
  [ShipmentStatus.InTransit]: { label: "در مسیر", tone: "default" },
  [ShipmentStatus.OutForDelivery]: { label: "خروج برای تحویل", tone: "warning" },
  [ShipmentStatus.Delivered]: { label: "تحویل شده", tone: "success" },
  [ShipmentStatus.FailedAttempt]: { label: "تلاش ناموفق", tone: "destructive" },
  [ShipmentStatus.Returned]: { label: "مرجوع شده", tone: "destructive" },
  [ShipmentStatus.Cancelled]: { label: "لغو شده", tone: "secondary" },
};

export const PRODUCT_STATUS_META: Record<ProductStatus, { label: string; tone: BadgeTone }> = {
  [ProductStatus.Draft]: { label: "پیش‌نویس", tone: "secondary" },
  [ProductStatus.Published]: { label: "منتشر شده", tone: "success" },
  [ProductStatus.OutOfStock]: { label: "ناموجود", tone: "warning" },
  [ProductStatus.Archived]: { label: "آرشیو شده", tone: "outline" },
  [ProductStatus.Discontinued]: { label: "توقف تولید", tone: "destructive" },
};

export const ATTRIBUTE_DATA_TYPE_LABELS: Record<AttributeDataType, string> = {
  [AttributeDataType.Text]: "متن",
  [AttributeDataType.Number]: "عدد",
  [AttributeDataType.Boolean]: "بله / خیر",
  [AttributeDataType.Select]: "انتخاب تکی",
  [AttributeDataType.MultiSelect]: "چند انتخابی",
};

export const INVENTORY_TX_LABELS: Record<InventoryTransactionType, string> = {
  [InventoryTransactionType.InitialStock]: "موجودی اولیه",
  [InventoryTransactionType.PurchaseRestock]: "شارژ / خرید جدید",
  [InventoryTransactionType.ManualIncrease]: "افزایش دستی",
  [InventoryTransactionType.ManualDecrease]: "کاهش دستی",
  [InventoryTransactionType.Reservation]: "رزرو سفارش",
  [InventoryTransactionType.ReservationRelease]: "آزادسازی رزرو",
  [InventoryTransactionType.SaleCommit]: "ثبت نهایی فروش",
  [InventoryTransactionType.OrderCancellationReturn]: "بازگشت از لغو سفارش",
  [InventoryTransactionType.RefundReturn]: "بازگشت از مرجوعی",
};

export const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  [DiscountType.FixedAmount]: "مبلغ ثابت",
  [DiscountType.Percentage]: "درصدی",
};

export const DISCOUNT_TARGET_LABELS: Record<DiscountTargetType, string> = {
  [DiscountTargetType.OrderTotal]: "کل سفارش",
  [DiscountTargetType.SpecificProducts]: "محصولات مشخص",
  [DiscountTargetType.SpecificCategories]: "دسته‌بندی‌های مشخص",
  [DiscountTargetType.Shipping]: "هزینه ارسال",
};

export const REVIEW_STATUS_META: Record<ReviewStatus, { label: string; tone: BadgeTone }> = {
  [ReviewStatus.Pending]: { label: "در انتظار تأیید", tone: "warning" },
  [ReviewStatus.Approved]: { label: "تأیید شده", tone: "success" },
  [ReviewStatus.Rejected]: { label: "رد شده", tone: "destructive" },
};

export const TICKET_STATUS_META: Record<TicketStatus, { label: string; tone: BadgeTone }> = {
  [TicketStatus.Open]: { label: "باز", tone: "info" },
  [TicketStatus.InProgress]: { label: "در حال بررسی", tone: "warning" },
  [TicketStatus.WaitingForCustomer]: { label: "در انتظار مشتری", tone: "secondary" },
  [TicketStatus.Resolved]: { label: "حل شده", tone: "success" },
  [TicketStatus.Closed]: { label: "بسته شده", tone: "outline" },
};

export const TICKET_PRIORITY_META: Record<TicketPriority, { label: string; tone: BadgeTone }> = {
  [TicketPriority.Low]: { label: "کم", tone: "secondary" },
  [TicketPriority.Normal]: { label: "عادی", tone: "info" },
  [TicketPriority.High]: { label: "بالا", tone: "warning" },
  [TicketPriority.Urgent]: { label: "فوری", tone: "destructive" },
};

export const BANNER_PLACEMENT_LABELS: Record<BannerPlacement, string> = {
  [BannerPlacement.HomeTop]: "بالای صفحه اصلی",
  [BannerPlacement.HomeMiddle]: "میانه صفحه اصلی",
  [BannerPlacement.HomeBottom]: "پایین صفحه اصلی",
  [BannerPlacement.CategoryTop]: "بالای صفحه دسته‌بندی",
  [BannerPlacement.Sidebar]: "نوار کناری",
};

export const REQUEST_TYPE_LABELS: Record<CustomerRequestType, string> = {
  [CustomerRequestType.Inquiry]: "استعلام قیمت / موجودی",
  [CustomerRequestType.Consultation]: "درخواست مشاوره",
};

export const REQUEST_STATUS_META: Record<CustomerRequestStatus, { label: string; tone: BadgeTone }> = {
  [CustomerRequestStatus.New]: { label: "جدید", tone: "info" },
  [CustomerRequestStatus.InProgress]: { label: "در حال پیگیری", tone: "warning" },
  [CustomerRequestStatus.Answered]: { label: "پاسخ داده شده", tone: "success" },
  [CustomerRequestStatus.Closed]: { label: "بسته شده", tone: "outline" },
};
