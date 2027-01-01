export type CategorySlug =
  | 'electronics'
  | 'phones'
  | 'fashion'
  | 'home'
  | 'vehicles'
  | 'agriculture'
  | 'beauty'
  | 'supermarket'
  | 'kids'
  | 'sports';

export type CardTone =
  | 'sky'
  | 'lime'
  | 'rose'
  | 'teal'
  | 'indigo'
  | 'pink'
  | 'amber'
  | 'slate'
  | 'emerald';

export type SellerType = 'individual' | 'business' | 'wholesaler';
export type SellingMode = 'retail' | 'wholesale' | 'both';
export type UgandaRegion = 'Central' | 'Western' | 'Eastern' | 'Northern';
export type FulfillmentOption = 'pickup' | 'self_delivery' | 'kisakye_courier';
export type DispatchTime = 'same_day' | '1_2_days' | '3_5_days';
export type SellerStatus = 'pending' | 'approved' | 'needs_info' | 'rejected';
export type IdDocumentType = 'none' | 'national_id' | 'passport' | 'driving_permit';
export type PayoutMethod = 'mtn_momo' | 'airtel_money' | 'bank_transfer';

export type SubscriptionPlan = 'daily' | 'weekly' | 'monthly';
export type SellerSubscriptionPlan = 'none' | SubscriptionPlan;
export type SellerSubscriptionStatus = 'none' | 'pending' | 'active' | 'expired';
export type SubscriptionRequestStatus = 'pending' | 'active' | 'rejected' | 'expired';

export type AppView =
  | 'home'
  | 'categories'
  | 'wishlist'
  | 'cart'
  | 'orders'
  | 'messages'
  | 'account'
  | 'seller-register'
  | 'seller-hub'
  | 'email-preferences'
  | 'admin-dashboard'
  | 'seller-storefront';

export interface ProductVariant {
  label: string;
  priceDeltaUgx: number;
  stockQty: number;
}

export interface Product {
  id: string;
  ownerId?: string;
  sellerShopName: string;
  title: string;
  description: string;
  category: CategorySlug;
  priceUgx: number;
  compareAtUgx: number;
  wholesale: boolean;
  minOrderQty: number;
  stockQty: number;
  emoji: string;
  tone: CardTone;
  images?: string[];
  district: string;
  rating?: number;
  reviewCount?: number;
  active: boolean;
  featured?: boolean;
  variantGroupLabel?: string;
  variants?: ProductVariant[];
  isLiveListing?: boolean;
  createdAt?: unknown;
}

export interface SellerProfile {
  ownerId: string;
  shopName: string;
  shopSlug: string;
  description: string;
  sellerType: SellerType;
  sellingMode: SellingMode;
  primaryCategory: CategorySlug;
  secondaryCategories: CategorySlug[];
  region: UgandaRegion;
  district: string;
  town: string;
  fulfillmentOptions: FulfillmentOption[];
  dispatchTime: DispatchTime;
  nationwideDelivery: boolean;
  status: SellerStatus;
  reviewNote: string;
  featured?: boolean;
  logoUrl?: string;
  coverUrl?: string;
  subscriptionPlan?: SellerSubscriptionPlan;
  subscriptionStatus?: SellerSubscriptionStatus;
  subscriptionExpiresAtMs?: number;
  lastVoucherCode?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SellerVerification {
  ownerId: string;
  legalName: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessRegNo: string;
  physicalAddress: string;
  idType: IdDocumentType;
  idNumber: string;
  idDocumentLabel: string;
  payoutMethod: PayoutMethod;
  payoutAccount: string;
  payoutName: string;
  bankName: string;
  agreedToTerms: boolean;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface SellerSubscription {
  id: string;
  ownerId: string;
  sellerShopName: string;
  plan: SubscriptionPlan;
  amountUgx: number;
  durationDays: number;
  paymentMethod: PayoutMethod;
  payerPhone: string;
  paymentRef: string;
  status: SubscriptionRequestStatus;
  reviewNote: string;
  expiresAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionVoucher {
  code: string;
  plan: SubscriptionPlan;
  amountUgx: number;
  durationDays: number;
  note: string;
  used: boolean;
  redeemedBy: string;
  redeemedShopName: string;
  redeemedAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SellerDraft {
  step: number;
  legalName: string;
  phone: string;
  whatsapp: string;
  sellerType: SellerType;
  shopName: string;
  shopSlug: string;
  description: string;
  sellingMode: SellingMode;
  primaryCategory: CategorySlug;
  secondaryCategories: CategorySlug[];
  businessRegNo: string;
  physicalAddress: string;
  region: UgandaRegion;
  district: string;
  town: string;
  fulfillmentOptions: FulfillmentOption[];
  dispatchTime: DispatchTime;
  nationwideDelivery: boolean;
  idType: IdDocumentType;
  idNumber: string;
  idDocumentLabel: string;
  payoutMethod: PayoutMethod;
  payoutAccount: string;
  payoutName: string;
  bankName: string;
  agreedToTerms: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
  variantLabel?: string;
  priceDeltaUgx?: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'cancelled';
export type OrderPaymentMethod = 'mobile_money' | 'cash_on_delivery';

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  deliveryAddress: string;
  deliveryZone?: string;
  promoCode?: string;
  discountUgx?: number;
  paymentMethod: OrderPaymentMethod;
  itemsSummary: string;
  itemCount: number;
  sellerNames: string;
  sellerIds?: string[];
  subtotalUgx: number;
  deliveryFeeUgx: number;
  totalUgx: number;
  status: OrderStatus;
  adminNote: string;
  trackingRef?: string;
  courierName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductReview {
  id: string;
  productId: string;
  productTitle: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  photoUrl?: string;
  createdAt?: unknown;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  participants: string[];
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  productId?: string;
  productTitle?: string;
  text: string;
  readBy: string[];
  createdAt?: unknown;
}

export interface StoreAnnouncement {
  enabled: boolean;
  message: string;
  tone: 'brand' | 'orange' | 'emerald';
  updatedAt?: unknown;
}

export interface NotificationPreferences {
  promotionalEmails: boolean;
  marketingNewsletters: boolean;
  orderNotifications: boolean;
  paymentConfirmations: boolean;
  securityNotifications: boolean;
  updatedAt?: unknown;
}

export interface AdminEmailSettings {
  nonEssentialEnabled: boolean;
  newBuyerAlerts: boolean;
  newSellerAlerts: boolean;
  newOrderAlerts: boolean;
  paymentAlerts: boolean;
  suspiciousActivityAlerts: boolean;
  complaintAlerts: boolean;
  updatedAt?: unknown;
}

export type PromoDiscountType = 'percent' | 'fixed' | 'free_delivery';

export interface PromoCode {
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderUgx: number;
  maxDiscountUgx: number;
  active: boolean;
  usageLimit: number;
  usedCount: number;
  expiresAtMs: number;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliveryZone {
  id: string;
  label: string;
  districts: string;
  feeUgx: number;
  eta: string;
  active: boolean;
}

export interface DeliveryZonesSettings {
  freeThresholdUgx: number;
  zones: DeliveryZone[];
  updatedAt?: unknown;
}

export interface PlatformConfig {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  sellerRegistrationOpen: boolean;
  heroHeadline: string;
  heroSubheadline: string;
  supportPhone: string;
  updatedAt?: unknown;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  targetType: string;
  targetLabel: string;
  adminEmail: string;
  detail: string;
  createdAt?: unknown;
}
