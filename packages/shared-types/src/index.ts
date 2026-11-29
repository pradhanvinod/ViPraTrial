export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  STAFF = 'STAFF',
  MANAGER = 'MANAGER',
  ADMIN = 'ADMIN',
}

export enum FulfilmentType {
  PICKUP = 'PICKUP',
  DINE_IN = 'DINE_IN',
  DELIVERY = 'DELIVERY',
}

export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PLACED = 'PLACED',
  ACCEPTED = 'ACCEPTED',
  PREPARING = 'PREPARING',
  READY = 'READY',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  AUTHORIZED = 'AUTHORIZED',
  CAPTURED = 'CAPTURED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum ReservationStatus {
  REQUESTED = 'REQUESTED',
  CONFIRMED = 'CONFIRMED',
  DECLINED = 'DECLINED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED',
  NO_SHOW = 'NO_SHOW',
}

export enum CouponType {
  PERCENT = 'PERCENT',
  FIXED = 'FIXED',
}

export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING_PAYMENT]: [
    OrderStatus.PLACED,
    OrderStatus.PAYMENT_FAILED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.PLACED]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
  [OrderStatus.READY]: [OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  [OrderStatus.COMPLETED]: [],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.PAYMENT_FAILED]: [OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface ModifierOptionDto {
  id: string;
  name: string;
  priceDeltaMinor: number;
  isAvailable: boolean;
  sortOrder: number;
}

export interface ModifierGroupDto {
  id: string;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: ModifierOptionDto[];
}

export interface ProductDto {
  id: string;
  categoryId: string;
  categorySlug?: string;
  categoryName?: string;
  name: string;
  slug: string;
  description: string;
  basePriceMinor: number;
  imageUrl: string | null;
  modelUrl: string | null;
  posterUrl: string | null;
  dietaryTags: string[];
  isAvailable: boolean;
  isFeatured: boolean;
  modifierGroups: ModifierGroupDto[];
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface QuoteItemInput {
  productId: string;
  quantity: number;
  modifierOptionIds: string[];
}

export interface OrderQuoteRequest {
  items: QuoteItemInput[];
  couponCode?: string;
  fulfilmentType: FulfilmentType;
}

export interface OrderQuoteLine {
  productId: string;
  productName: string;
  quantity: number;
  unitBaseMinor: number;
  modifierDeltaMinor: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  selectedModifiers: Array<{ id: string; groupName: string; name: string; priceDeltaMinor: number }>;
}

export interface OrderQuoteResponse {
  currency: string;
  lines: OrderQuoteLine[];
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  feeMinor: number;
  totalMinor: number;
  appliedCoupon: { code: string; type: CouponType; value: number } | null;
}

export interface PublicSettingsDto {
  cafeName: string;
  tagline: string;
  isPlaceholderBranding: boolean;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  currency: string;
  taxRateBps: number;
  packagingFeeMinor: number;
  deliveryFeeMinor: number;
  minDeliveryOrderMinor: number;
  supportedFulfilments: FulfilmentType[];
  openingHours: Record<string, { open: string; close: string; closed?: boolean }>;
  heroHeadline: string;
  heroSubheadline: string;
  storySummary: string;
  reservationSlotMinutes: number;
  reservationMaxCapacity: number;
  reservationMaxPartySize: number;
  reservationAutoConfirm: boolean;
}
