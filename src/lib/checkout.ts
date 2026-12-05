import type { CartCurrency } from './garmentsPilot';
export interface CheckoutItem { product?: string; garment?: string; quantity: number; size?: string; colour?: string }
export interface CheckoutRequest {
  orderItems: CheckoutItem[];
  destinationCountry: string;
  shippingAddress?: string;
  currency?: CartCurrency;
  showRubleEstimate?: boolean;
  language?: 'en' | 'th' | 'ru';
  fulfillment?: 'shipping' | 'cafe_pickup';
  discountCode?: string | null;
}
export interface CheckoutQuote {
  quoteId: string;
  currency: CartCurrency;
  fulfillment?: 'shipping' | 'cafe_pickup';
  destinationCountry: string;
  orderItems: Array<CheckoutItem & { name: string; price?: number; unitMinor?: number; weight?: number; image?: string }>;
  subtotalCents: number;
  discountCents: number;
  discountCode: string | null;
  totalCents: number;
  rubleEstimate?: { amountMinor: number; published: string };
  shipping: {
    service: string;
    rateVersion: string;
    productWeightGrams: number;
    packagingGrams?: number;
    packedWeightGrams: number | null;
    requiresDispatchWeight?: boolean;
    shippingCents: number;
  };
}
