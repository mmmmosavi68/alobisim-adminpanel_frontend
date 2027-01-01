// ─── Enums (numeric values matching backend C# enums) ────────────────────────

export const ProductStatus = {
  Draft: 0,
  Published: 1,
  OutOfStock: 2,
  Archived: 3,
  Discontinued: 4,
} as const;
export type ProductStatus = (typeof ProductStatus)[keyof typeof ProductStatus];

export const AttributeDataType = {
  Text: 1,
  Number: 2,
  Boolean: 3,
  Select: 4,
  MultiSelect: 5,
} as const;
export type AttributeDataType = (typeof AttributeDataType)[keyof typeof AttributeDataType];

export const InventoryTransactionType = {
  InitialStock: 1,
  PurchaseRestock: 2,
  ManualIncrease: 3,
  ManualDecrease: 4,
  Reservation: 5,
  ReservationRelease: 6,
  SaleCommit: 7,
  OrderCancellationReturn: 8,
  RefundReturn: 9,
} as const;
export type InventoryTransactionType =
  (typeof InventoryTransactionType)[keyof typeof InventoryTransactionType];

export const DiscountType = {
  FixedAmount: 1,
  Percentage: 2,
} as const;
export type DiscountType = (typeof DiscountType)[keyof typeof DiscountType];

export const DiscountTargetType = {
  OrderTotal: 1,
  SpecificProducts: 2,
  SpecificCategories: 3,
  Shipping: 4,
} as const;
export type DiscountTargetType = (typeof DiscountTargetType)[keyof typeof DiscountTargetType];

export const OrderStatus = {
  Pending: 1,
  AwaitingPayment: 2,
  Paid: 3,
  Processing: 4,
  PreparingShipment: 5,
  Shipped: 6,
  Delivered: 7,
  Cancelled: 8,
  Refunded: 9,
  PartiallyRefunded: 10,
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const OrderPaymentStatus = {
  Unpaid: 1,
  Pending: 2,
  Paid: 3,
  Failed: 4,
  Refunded: 5,
  PartiallyRefunded: 6,
  Cancelled: 7,
} as const;
export type OrderPaymentStatus = (typeof OrderPaymentStatus)[keyof typeof OrderPaymentStatus];

export const PaymentStatus = {
  Initiated: 1,
  Pending: 2,
  Succeeded: 3,
  Failed: 4,
  Cancelled: 5,
  Expired: 6,
  Uncertain: 7,
  Refunded: 8,
  PartiallyRefunded: 9,
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const RefundStatus = {
  Pending: 1,
  Succeeded: 2,
  Failed: 3,
} as const;
export type RefundStatus = (typeof RefundStatus)[keyof typeof RefundStatus];

export const ShipmentStatus = {
  Pending: 1,
  ReadyForPickup: 2,
  PickedUp: 3,
  InTransit: 4,
  OutForDelivery: 5,
  Delivered: 6,
  FailedAttempt: 7,
  Returned: 8,
  Cancelled: 9,
} as const;
export type ShipmentStatus = (typeof ShipmentStatus)[keyof typeof ShipmentStatus];

export const ReviewStatus = {
  Pending: 1,
  Approved: 2,
  Rejected: 3,
} as const;
export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus];

export const TicketStatus = {
  Open: 1,
  InProgress: 2,
  WaitingForCustomer: 3,
  Resolved: 4,
  Closed: 5,
} as const;
export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

export const TicketPriority = {
  Low: 1,
  Normal: 2,
  High: 3,
  Urgent: 4,
} as const;
export type TicketPriority = (typeof TicketPriority)[keyof typeof TicketPriority];

export const BannerPlacement = {
  HomeTop: 1,
  HomeMiddle: 2,
  HomeBottom: 3,
  CategoryTop: 4,
  Sidebar: 5,
} as const;
export type BannerPlacement = (typeof BannerPlacement)[keyof typeof BannerPlacement];

export const CustomerRequestType = {
  Inquiry: 1,
  Consultation: 2,
} as const;
export type CustomerRequestType =
  (typeof CustomerRequestType)[keyof typeof CustomerRequestType];

export const CustomerRequestStatus = {
  New: 1,
  InProgress: 2,
  Answered: 3,
  Closed: 4,
} as const;
export type CustomerRequestStatus =
  (typeof CustomerRequestStatus)[keyof typeof CustomerRequestStatus];

// ─── Roles & Sessions ────────────────────────────────────────────────────────

export interface RoleAdminDto {
  id: number;
  nameEn: string;
  nameFa: string;
  isActive: boolean;
}

export interface RoleInput {
  nameEn: string;
  nameFa: string;
}

export interface AdminSessionListDto {
  id: string;
  ownerId: string;
  owner: string;
  deviceName: string;
  ipAddress: string;
  createdDate: string;
  lastUsedAt?: string | null;
}

// ─── Catalog: Brands, Categories, Products, Specifications, Reviews, Media ───

export interface BrandDto {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  description?: string | null;
  websiteUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface CreateBrandDto {
  name: string;
  slug?: string | null;
  logoUrl?: string | null;
  description?: string | null;
  websiteUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  parentName?: string | null;
  displayOrder: number;
  isActive: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
}

export interface CategoryTreeDto {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  parentId?: string | null;
  displayOrder: number;
  isActive: boolean;
  children: CategoryTreeDto[];
}

export interface CreateCategoryDto {
  name: string;
  slug?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  displayOrder: number;
  isActive: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
}

export interface ProductPriceDto {
  currency: string;
  originalPrice: number;
  sellingPrice: number;
  discountedPrice?: number | null;
  effectivePrice: number;
  hasActiveDiscount: boolean;
  discountEndAtUtc?: string | null;
}

export interface ProductPriceRequestDto {
  originalPrice: number;
  sellingPrice: number;
  discountedPrice?: number | null;
  discountStartAtUtc?: string | null;
  discountEndAtUtc?: string | null;
}

export interface ProductImageDto {
  id?: string;
  productVariantId?: string | null;
  imageUrl: string;
  altText?: string | null;
  isMain: boolean;
  displayOrder: number;
}

export interface ProductVariantDto {
  id: string;
  name: string;
  sku: string;
  colorName?: string | null;
  colorHex?: string | null;
  modelCode?: string | null;
  packageOption?: string | null;
  weightGrams?: number | null;
  isDefault: boolean;
  displayOrder: number;
  isActive: boolean;
  price?: ProductPriceDto | null;
  availableStock: number;
}

export interface CreateProductVariantDto {
  name: string;
  sku: string;
  colorName?: string | null;
  colorHex?: string | null;
  modelCode?: string | null;
  packageOption?: string | null;
  weightGrams?: number | null;
  isDefault: boolean;
  displayOrder: number;
  isActive: boolean;
  price?: ProductPriceRequestDto | null;
  initialStock?: number | null;
  minimumStockThreshold?: number | null;
}

export interface ProductSpecificationItemDto {
  attributeId: string;
  attributeName: string;
  attributeCode: string;
  unit?: string | null;
  attributeValueId?: string | null;
  valueText?: string | null;
  numericValue?: number | null;
  booleanValue?: boolean | null;
  isHighlighted: boolean;
}

export interface ProductSpecValueRequestDto {
  attributeId: string;
  attributeValueId?: string | null;
  rawValue?: string | null;
  numericValue?: number | null;
  booleanValue?: boolean | null;
  displayOrder: number;
  isHighlighted: boolean;
}

export interface ProductListDto {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription?: string | null;
  mainImageUrl?: string | null;
  brandId?: string | null;
  brandName?: string | null;
  primaryCategoryId?: string | null;
  primaryCategoryName?: string | null;
  status: ProductStatus;
  isPublished: boolean;
  isFeatured: boolean;
  isNew: boolean;
  hasVariants: boolean;
  price: ProductPriceDto;
  availableStock: number;
  inStock: boolean;
  averageRating: number;
  reviewCount: number;
}

export interface ProductDetailsDto extends ProductListDto {
  fullDescription?: string | null;
  brandSlug?: string | null;
  categories: CategoryDto[];
  isPhysical: boolean;
  weightGrams?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  images: ProductImageDto[];
  variants: ProductVariantDto[];
  specifications: ProductSpecificationItemDto[];
  tags: string[];
}

export interface CreateProductDto {
  name: string;
  slug?: string | null;
  sku: string;
  shortDescription?: string | null;
  fullDescription?: string | null;
  mainImageUrl?: string | null;
  brandId?: string | null;
  primaryCategoryId?: string | null;
  categoryIds?: string[] | null;
  status: ProductStatus;
  isPublished: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isPhysical: boolean;
  weightGrams?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  price: ProductPriceRequestDto;
  initialStock: number;
  minimumStockThreshold: number;
  tags?: string[] | null;
  images?: ProductImageDto[] | null;
  variants?: CreateProductVariantDto[] | null;
  specifications?: ProductSpecValueRequestDto[] | null;
}

export interface UpdateProductDto {
  name?: string | null;
  slug?: string | null;
  sku?: string | null;
  shortDescription?: string | null;
  fullDescription?: string | null;
  mainImageUrl?: string | null;
  brandId?: string | null;
  primaryCategoryId?: string | null;
  categoryIds?: string[] | null;
  status?: ProductStatus | null;
  isPublished?: boolean | null;
  isFeatured?: boolean | null;
  isNew?: boolean | null;
  isActive?: boolean | null;
  isPhysical?: boolean | null;
  weightGrams?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoKeywords?: string | null;
  price?: ProductPriceRequestDto | null;
  tags?: string[] | null;
  images?: ProductImageDto[] | null;
  specifications?: ProductSpecValueRequestDto[] | null;
}

export interface ProductFilterQuery {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  categoryId?: string;
  brandId?: string;
  inStockOnly?: boolean;
  isFeatured?: boolean;
  isPublished?: boolean;
  status?: ProductStatus;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

export interface ProductAttributeValueDto {
  id?: string | null;
  value: string;
  displayText?: string | null;
  displayOrder: number;
}

export interface ProductAttributeDto {
  id: string;
  name: string;
  code: string;
  dataType: AttributeDataType;
  unit?: string | null;
  description?: string | null;
  isFilterable: boolean;
  isComparable: boolean;
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  allowedValues: ProductAttributeValueDto[];
}

export interface CreateProductAttributeDto {
  name: string;
  code: string;
  dataType: AttributeDataType;
  unit?: string | null;
  description?: string | null;
  isFilterable: boolean;
  isComparable: boolean;
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  allowedValues?: ProductAttributeValueDto[] | null;
}

export interface CategoryAttributeDto {
  attributeId: string;
  name: string;
  code: string;
  dataType: AttributeDataType;
  unit?: string | null;
  isRequired: boolean;
  displayOrder: number;
  allowedValues: ProductAttributeValueDto[];
}

export interface SetCategoryAttributeItemDto {
  attributeId: string;
  isRequired: boolean;
  displayOrder: number;
}

export interface ProductSpecificationDto {
  id: string;
  productId: string;
  attributeId: string;
  attributeName: string;
  attributeCode: string;
  dataType: AttributeDataType;
  unit?: string | null;
  attributeValueId?: string | null;
  rawValue?: string | null;
  selectedDisplayText?: string | null;
  numericValue?: number | null;
  booleanValue?: boolean | null;
  displayOrder: number;
  isHighlighted: boolean;
}

export interface ReviewDto {
  id: string;
  productId: string;
  productName?: string | null;
  userId: string;
  authorDisplayName: string;
  rating: number;
  title?: string | null;
  comment: string;
  pros?: string | null;
  cons?: string | null;
  status: ReviewStatus;
  isVerifiedPurchase: boolean;
  createdDate: string;
}

export interface ModerateReviewDto {
  status: ReviewStatus;
  moderationNote?: string | null;
}

export interface UploadedFileDto {
  fileId: string;
  storageKey: string;
  publicUrl: string;
  contentType: string;
  sizeBytes: number;
}

// ─── Inventory ───────────────────────────────────────────────────────────────

export interface InventoryDto {
  id: string;
  productId: string;
  productName: string;
  productVariantId?: string | null;
  variantName?: string | null;
  sku: string;
  availableQuantity: number;
  reservedQuantity: number;
  minimumStockThreshold: number;
  warehouseLocation?: string | null;
  isLowStock: boolean;
}

export interface InventoryAdjustmentDto {
  productId: string;
  productVariantId?: string | null;
  transactionType: InventoryTransactionType;
  quantityDelta: number;
  minimumStockThreshold?: number | null;
  warehouseLocation?: string | null;
  note?: string | null;
}

export interface InventoryTransactionDto {
  id: string;
  inventoryId: string;
  productId: string;
  productVariantId?: string | null;
  transactionType: InventoryTransactionType;
  quantityDelta: number;
  availableBefore: number;
  availableAfter: number;
  reservedBefore: number;
  reservedAfter: number;
  referenceType?: string | null;
  referenceId?: string | null;
  note?: string | null;
  createdDate: string;
}

// ─── Discounts, Coupons, Promotions ──────────────────────────────────────────

export interface CouponDto {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  targetType: DiscountTargetType;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  usageLimit?: number | null;
  usageCount: number;
  perCustomerLimit?: number | null;
  minimumOrderAmount?: number | null;
  maximumDiscountAmount?: number | null;
  isFirstOrderOnly: boolean;
  isActive: boolean;
  productIds: string[];
  categoryIds: string[];
}

export interface CreateCouponDto {
  code: string;
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  targetType: DiscountTargetType;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  minimumOrderAmount?: number | null;
  maximumDiscountAmount?: number | null;
  isFirstOrderOnly: boolean;
  isActive: boolean;
  productIds?: string[] | null;
  categoryIds?: string[] | null;
}

export interface DiscountDto {
  id: string;
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  targetType: DiscountTargetType;
  targetProductId?: string | null;
  targetCategoryId?: string | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  maximumDiscountAmount?: number | null;
  priority: number;
  isActive: boolean;
}

export interface CreateDiscountDto {
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  targetType: DiscountTargetType;
  targetProductId?: string | null;
  targetCategoryId?: string | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  maximumDiscountAmount?: number | null;
  priority: number;
  isActive: boolean;
}

export interface PromotionDto {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  badgeText?: string | null;
  bannerImageUrl?: string | null;
  discountId?: string | null;
  couponId?: string | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface CreatePromotionDto {
  title: string;
  slug?: string | null;
  description?: string | null;
  badgeText?: string | null;
  bannerImageUrl?: string | null;
  discountId?: string | null;
  couponId?: string | null;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  displayOrder: number;
  isActive: boolean;
}

// ─── Orders, Payments, Shipping ──────────────────────────────────────────────

export interface OrderItemDto {
  id: string;
  productId: string;
  productVariantId?: string | null;
  productName: string;
  variantName?: string | null;
  sku: string;
  mainImageUrl?: string | null;
  unitOriginalPrice: number;
  unitPrice: number;
  quantity: number;
  discountAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface OrderStatusHistoryDto {
  id: string;
  fromStatus?: OrderStatus | null;
  toStatus: OrderStatus;
  note?: string | null;
  changedByUserId?: string | null;
  isSystemGenerated: boolean;
  createdDate: string;
}

export interface PaymentStatusDto {
  id: string;
  orderId: string;
  gatewayName: string;
  amount: number;
  refundedAmount: number;
  currency: string;
  status: PaymentStatus;
  authority?: string | null;
  gatewayReferenceId?: string | null;
  trackingCode?: string | null;
  maskedCardNumber?: string | null;
  verifiedAtUtc?: string | null;
  failureReason?: string | null;
  createdDate: string;
}

export interface RefundResultDto {
  id: string;
  paymentId: string;
  orderId: string;
  amount: number;
  reason: string;
  status: RefundStatus;
  gatewayRefundReference?: string | null;
  processedAtUtc?: string | null;
}

export interface PaymentAdminDto extends PaymentStatusDto {
  orderNumber?: string | null;
  userId: string;
  refunds: RefundResultDto[];
}

export interface RefundRequestDto {
  amount: number;
  reason: string;
}

export interface ShipmentTrackingDto {
  id: string;
  status: ShipmentStatus;
  location?: string | null;
  description: string;
  occurredAtUtc: string;
}

export interface ShipmentDto {
  id: string;
  orderId: string;
  shippingMethodId?: string | null;
  carrierName: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  status: ShipmentStatus;
  shippingCost: number;
  weightGrams?: number | null;
  shippedAtUtc?: string | null;
  deliveredAtUtc?: string | null;
  notes?: string | null;
  trackingHistory: ShipmentTrackingDto[];
}

export interface CreateShipmentDto {
  orderId: string;
  shippingMethodId?: string | null;
  carrierName: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  shippingCost: number;
  weightGrams?: number | null;
  notes?: string | null;
}

export interface UpdateShipmentDto {
  status: ShipmentStatus;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  location?: string | null;
  description?: string | null;
  notes?: string | null;
}

export interface ShippingMethodDto {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  providerCode: string;
  baseCost: number;
  freeShippingThreshold?: number | null;
  estimatedMinDays: number;
  estimatedMaxDays: number;
  maxWeightGrams?: number | null;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateShippingMethodDto {
  name: string;
  code: string;
  description?: string | null;
  providerCode: string;
  baseCost: number;
  freeShippingThreshold?: number | null;
  estimatedMinDays: number;
  estimatedMaxDays: number;
  maxWeightGrams?: number | null;
  shippingZoneId?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  userId: string;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  shippingCost: number;
  taxAmount: number;
  totalAmount: number;
  payableAmount: number;
  refundedAmount: number;
  couponCode?: string | null;
  shippingMethodName?: string | null;
  recipientName: string;
  recipientMobile: string;
  province: string;
  city: string;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  createdDate: string;
  paidAtUtc?: string | null;
  itemsCount: number;
}

export interface OrderDetailsDto extends OrderDto {
  addressDetails: string;
  postalCode: string;
  buildingNumber?: string | null;
  unitNumber?: string | null;
  customerNotes?: string | null;
  adminNotes?: string | null;
  shippedAtUtc?: string | null;
  deliveredAtUtc?: string | null;
  cancelledAtUtc?: string | null;
  cancellationReason?: string | null;
  items: OrderItemDto[];
  statusHistory: OrderStatusHistoryDto[];
  payments: PaymentStatusDto[];
  shipments: ShipmentDto[];
}

export interface UpdateOrderStatusDto {
  status: OrderStatus;
  note?: string | null;
  adminNotes?: string | null;
}

// ─── Customers, Support, Notifications ───────────────────────────────────────

export interface CustomerSummaryDto {
  id: string;
  userName: string;
  phoneNumber?: string | null;
  emailAddress?: string | null;
  fullName?: string | null;
  isActive: boolean;
  createdDate: string;
  lastLoginDate?: string | null;
}

export interface CustomerProfileDto {
  id: string;
  userName: string;
  phoneNumber?: string | null;
  phoneNumberConfirmed: boolean;
  emailAddress?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fatherName?: string | null;
  nationalCode?: string | null;
  gender?: number | null;
  createdDate: string;
}

export interface CustomerAddressDto {
  id: string;
  title: string;
  recipientName: string;
  mobileNumber: string;
  province: string;
  city: string;
  addressDetails: string;
  postalCode: string;
  buildingNumber?: string | null;
  unitNumber?: string | null;
  floor?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isDefault: boolean;
}

export interface TicketMessageDto {
  id: string;
  senderUserId: string;
  isFromStaff: boolean;
  message: string;
  attachmentUrl?: string | null;
  createdDate: string;
}

export interface TicketDto {
  id: string;
  ticketNumber: string;
  userId: string;
  orderId?: string | null;
  subject: string;
  department: string;
  priority: TicketPriority;
  status: TicketStatus;
  lastMessageAtUtc: string;
  createdDate: string;
}

export interface TicketDetailsDto extends TicketDto {
  messages: TicketMessageDto[];
}

export interface NotificationInput {
  customerId?: string | null;
  title: string;
  body: string;
}

export interface SentDto {
  recipients: number;
}

// ─── Content, Engagement, Settings ───────────────────────────────────────────

export interface BannerDto {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  targetUrl?: string | null;
  placement: BannerPlacement;
  displayOrder: number;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  isActive: boolean;
}

export interface CreateBannerDto {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  targetUrl?: string | null;
  placement: BannerPlacement;
  displayOrder: number;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  isActive: boolean;
}

export interface SliderDto {
  id: string;
  title: string;
  subtitle?: string | null;
  buttonText?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  targetUrl?: string | null;
  displayOrder: number;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  isActive: boolean;
}

export interface CreateSliderDto {
  title: string;
  subtitle?: string | null;
  buttonText?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  targetUrl?: string | null;
  displayOrder: number;
  startsAtUtc?: string | null;
  endsAtUtc?: string | null;
  isActive: boolean;
}

export interface ArticleCategoryDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  displayOrder: number;
}

export interface CreateArticleCategoryDto {
  name: string;
  slug?: string | null;
  description?: string | null;
  displayOrder: number;
}

export interface ArticleDto {
  id: string;
  articleCategoryId?: string | null;
  categoryName?: string | null;
  title: string;
  slug: string;
  summary?: string | null;
  content?: string | null;
  coverImageUrl?: string | null;
  authorName?: string | null;
  isPublished: boolean;
  publishedAtUtc?: string | null;
  viewCount: number;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface CreateArticleDto {
  articleCategoryId?: string | null;
  title: string;
  slug?: string | null;
  summary?: string | null;
  content?: string | null;
  coverImageUrl?: string | null;
  authorName?: string | null;
  isPublished: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export interface SubscriberDto {
  id: string;
  email: string;
  isActive: boolean;
  createdDate: string;
}

export interface AdminFaqDto {
  id: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
}

export interface FaqInput {
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
}

export interface AdminRequestDto {
  id: string;
  type: CustomerRequestType;
  status: CustomerRequestStatus;
  customerId?: string | null;
  productId?: string | null;
  fullName: string;
  mobileNumber: string;
  subject?: string | null;
  message: string;
  adminNote?: string | null;
  createdDate: string;
}

export interface RequestUpdateInput {
  status: CustomerRequestStatus;
  adminNote?: string | null;
}

export interface StoreSettingDto {
  id: string;
  key: string;
  value: string;
  group: string;
  description?: string | null;
  isPublic: boolean;
}

export interface UpsertStoreSettingDto {
  key: string;
  value: string;
  group: string;
  description?: string | null;
  isPublic: boolean;
}

export interface ContactInfoDto {
  title: string;
  phone?: string | null;
  supportPhone?: string | null;
  email?: string | null;
  address?: string | null;
  workingHours?: string | null;
  instagramUrl?: string | null;
  telegramUrl?: string | null;
  whatsAppNumber?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface StorePolicyDto {
  id: string;
  title: string;
  slug: string;
  policyType: string;
  content?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface UpsertStorePolicyDto {
  title: string;
  slug?: string | null;
  policyType: string;
  content?: string | null;
  displayOrder: number;
  isActive: boolean;
}

export interface StorefrontHomeDto {
  featuredCategoryIds: string[];
  featuredBrandIds: string[];
}

// ─── Reports ─────────────────────────────────────────────────────────────────

export interface SalesOverviewDto {
  currency: string;
  totalOrders: number;
  pendingOrders: number;
  paidOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  refundedOrders: number;
  grossRevenue: number;
  totalDiscounts: number;
  totalShippingRevenue: number;
  totalRefunded: number;
  netRevenue: number;
  averageOrderValue: number;
}

export interface SalesChartDto {
  dateUtc: string;
  orderCount: number;
  revenue: number;
}

export interface OrderStatusCountDto {
  status: OrderStatus;
  count: number;
  totalAmount: number;
}

export interface OrderStatisticsDto {
  overview: SalesOverviewDto;
  statusDistribution: OrderStatusCountDto[];
}

export interface BestSellingProductDto {
  productId: string;
  productName: string;
  sku: string;
  totalQuantitySold: number;
  totalRevenue: number;
}

export interface InventoryReportDto {
  inventoryId: string;
  productId: string;
  productName: string;
  productVariantId?: string | null;
  variantName?: string | null;
  sku: string;
  availableQuantity: number;
  reservedQuantity: number;
  minimumStockThreshold: number;
}

export interface CustomerStatisticsDto {
  totalCustomers: number;
  activeCustomers: number;
  newCustomersInPeriod: number;
  customersWithOrders: number;
}

export interface PaymentStatisticsDto {
  currency: string;
  totalPayments: number;
  succeededPayments: number;
  failedPayments: number;
  pendingPayments: number;
  refundedPayments: number;
  totalSucceededAmount: number;
  totalRefundedAmount: number;
}
