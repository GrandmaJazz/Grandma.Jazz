//src/app/checkout/page.tsx
'use client';

import { AccentText } from '@/components/AccentText';

import { useEffect, useRef, useState } from 'react';
import LogoLoadingSpinner from '@/components/LogoLoadingSpinner';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { OrderAPI } from '@/lib/api';
import { AnimatedSection } from '@/components/AnimatedSection';
import { Button } from '@/components/ui/Button';
import Image from '@/components/ResponsiveImage';
import { toast } from 'react-hot-toast';
import type { CheckoutQuote, CheckoutRequest } from '@/lib/checkout';
import { checkoutMoney, garmentPilot, pilotCurrencies, type CartCurrency } from '@/lib/garmentsPilot';
import Link from 'next/link';
import { checkoutLanguages, checkoutLabel, resolveCheckoutLanguage, type CheckoutLanguage } from '@/lib/checkoutLanguage';
import { cartItemKey, productColours } from '@/lib/productOptions';
import { useSiteLanguage } from '../../../shared/site/useSiteLanguage';
import { trackBeginCheckout } from '@/lib/ecommerceAnalytics';

export default function CheckoutPage() {
  const { user, isAuthenticated, isAuthLoading } = useAuth();
  const { items, totalItems, loadCartDetails, isCartReady, setItemColour, garmentCurrency } = useCart();
  const router = useRouter();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shippingAddress, setShippingAddress] = useState('');
  const [addressError, setAddressError] = useState('');
  const [destinationCountry, setDestinationCountry] = useState('Thailand');
  const hasGarment = items.some(item => item.garment);
  const { language: siteLanguage } = useSiteLanguage();
  const [checkoutLanguageChoice, setCheckoutLanguageChoice] = useState<CheckoutLanguage>();
  const language = hasGarment ? resolveCheckoutLanguage(siteLanguage, checkoutLanguageChoice) : 'en';
  const [showRubleEstimate, setShowRubleEstimate] = useState(false);
  const t = (key: Parameters<typeof checkoutLabel>[1]) => checkoutLabel(language, key);
  const [currencyChoice, setCurrencyChoice] = useState<CartCurrency | null>(null);
  const [fulfillment, setFulfillment] = useState<'shipping' | 'cafe_pickup'>('shipping');
  const pickupOnly = items.some(item => item.garment && item.garment !== garmentPilot);
  const activeFulfillment = pickupOnly ? 'cafe_pickup' : fulfillment;
  const pickup = hasGarment && activeFulfillment === 'cafe_pickup';
  const [shirtSize, setShirtSize] = useState('');
  const missingColour = items.some(item => productColours[item.productId] && !item.colour);
  const hasShirt = items.some(item => item.productId === '6aaa37d4af0110889be25e6c');
  const [countries, setCountries] = useState<string[]>([]);
  const [countriesError, setCountriesError] = useState('');
  const [quoteResult, setQuoteResult] = useState<{ key: string; quote: CheckoutQuote } | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoteRevision, setQuoteRevision] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const confirmDialog = useRef<HTMLDivElement>(null);
  const [discountCode, setDiscountCode] = useState('');
  const [selectedDiscountCode, setSelectedDiscountCode] = useState<string | null>(null);
  const destinationAllowed = hasGarment || (!countriesError && countries.includes(destinationCountry));
  const quoteKey = JSON.stringify({ orderItems: items.map(item => item.garment ? ({ garment: item.garment, quantity: 1 }) : ({ product: item.productId, quantity: item.quantity, ...(item.colour ? { colour: item.colour } : {}), ...(item.productId === '6aaa37d4af0110889be25e6c' && shirtSize ? { size: shirtSize } : {}) })),
    destinationCountry: hasGarment ? 'Thailand' : destinationCountry, discountCode: selectedDiscountCode,
    ...(hasGarment ? { currency: currencyChoice || garmentCurrency, fulfillment:activeFulfillment, ...(showRubleEstimate ? { showRubleEstimate: true } : {}), ...(language === 'en' ? {} : { language }), ...(pickup ? {} : { shippingAddress: shippingAddress.trim() }) } : {}) });
  const quote = quoteResult?.key === quoteKey ? quoteResult.quote : null;
  const currency = quote?.currency || (hasGarment ? currencyChoice || garmentCurrency : 'USD');
  const money = (amount: number) => checkoutMoney(amount, currency, language);
  const shippingCost = quote ? quote.shipping.shippingCents / 100 : 0;
  const appliedDiscount = quote?.discountCode ? { code: quote.discountCode, discountAmount: quote.discountCents / 100 } : null;
  const isValidatingDiscount = !!selectedDiscountCode && !quote && !quoteError;
  const catalogueSubtotal = !hasGarment && items.every(item => (!hasGarment || !!quote) && typeof item.price === 'number' && Number.isFinite(item.price))
    ? items.reduce((sum, item) => sum + (item.price as number) * item.quantity, 0) : null;

  useEffect(() => {
    if (items.length > 0) void loadCartDetails();
  }, [items.length, loadCartDetails]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: A manual retry also reloads destinations.
  useEffect(() => {
    let active = true;
    setCountriesError('');
    OrderAPI.shippingConfig().then(result => {
      if (active) setCountries(result.countries);
    }).catch(() => { if (active) setCountriesError('Unable to load shipping destinations. Please retry.'); });
    return () => { active = false; };
  }, [quoteRevision]);

  // Add animation keyframes
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes fadeInSlide {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes scaleIn {
        from { opacity: 0; transform: scale(0.95); }
        to { opacity: 1; transform: scale(1); }
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
      document.body.style.overflow = '';
    };
  }, []);

  // Redirect if not logged in or cart is empty
  useEffect(() => {
    if (!isAuthLoading) {
      if (!isAuthenticated) {
        router.push('/login?redirect=/checkout');
      } else if (isCartReady && items.length === 0) {
        router.push('/products/');
        toast.error('Your cart is empty');
      }
    }
  }, [isAuthenticated, isAuthLoading, items.length, router, isCartReady]);

  // Set initial shipping address from user profile
  useEffect(() => {
    if (user?.address) {
      setShippingAddress(user.address);
    }
  }, [user]);

  // Abort obsolete requests and immediately invalidate a quote when cart/country/code changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: quoteRevision explicitly retries a failed or changed quote.
  useEffect(() => {
    if (!isAuthenticated || items.length === 0 || (hasShirt && !shirtSize) || missingColour) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let active = true;
    setQuoteResult(null);
    setQuoteError('');
    setShowConfirmModal(false);
    document.body.style.overflow = '';
    const request = JSON.parse(quoteKey) as CheckoutRequest;
    if (request.fulfillment === 'shipping' && !request.shippingAddress) {
      clearTimeout(timeout);
      return;
    }
    const debounce = setTimeout(() => OrderAPI.quote(request, controller.signal).then(result => {
      if (active) setQuoteResult({ key: quoteKey, quote: result.quote });
    }).catch((error: unknown) => {
      if (active) setQuoteError(error instanceof Error ? error.message : 'Unable to calculate shipping. Please retry.');
    }).finally(() => clearTimeout(timeout)), request.fulfillment ? 350 : 0);
    return () => { active = false; clearTimeout(debounce); clearTimeout(timeout); controller.abort(); };
  }, [quoteKey, isAuthenticated, items.length, quoteRevision, hasShirt, shirtSize, missingColour]);

  useEffect(() => {
    if (!showConfirmModal) return;
    const panel = confirmDialog.current;
    if (!panel) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.focus({ preventScroll: true });
    const keepFocusInDialog = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setShowConfirmModal(false);
        document.body.style.overflow = '';
        return;
      }
      if (event.key !== 'Tab') return;
      const buttons = [...panel.querySelectorAll<HTMLElement>('button:not([disabled])')];
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      const active = document.activeElement;
      if (!buttons.includes(active as HTMLElement) || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', keepFocusInDialog);
    return () => {
      document.removeEventListener('keydown', keepFocusInDialog);
      trigger?.focus({ preventScroll: true });
    };
  }, [showConfirmModal]);

  // Validate form
  const validateForm = () => {
    let isValid = true;

    if (!pickup && !shippingAddress.trim()) {
      setAddressError('Shipping address is required');
      isValid = false;
    } else {
      setAddressError('');
    }

    if (!user?.profileComplete) {
      toast.error('Please complete your profile before checkout');
      router.push('/profile?redirect=/checkout');
      isValid = false;
    }

    return isValid;
  };

  // เปิด confirmation modal
  const handleProceedToPayment = () => {
    if (!validateForm()) {
      return;
    }

    if (hasShirt && !shirtSize) { toast.error('Choose your T-shirt size before payment.'); return; }
    if (!quote || quoteError || !destinationAllowed) {
      toast.error('Wait for a valid shipping quote before payment.');
      return;
    }

    if (!hasGarment) trackBeginCheckout(quote);
    // แสดง confirmation modal
    setShowConfirmModal(true);
    document.body.style.overflow = 'hidden';
  };

  // ปิด modal
  const closeConfirmModal = () => {
    setShowConfirmModal(false);
    document.body.style.overflow = '';
  };

  const handleApplyDiscount = () => {
    if (discountCode.trim()) setSelectedDiscountCode(discountCode.trim().toUpperCase());
  };
  const handleRemoveDiscount = () => {
    setDiscountCode('');
    setSelectedDiscountCode(null);
  };

  // Handle checkout หลังจากยืนยันแล้ว
  const confirmCheckout = async () => {
    if (!quote || quoteError || !destinationAllowed || !validateForm() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await OrderAPI.create({
        ...JSON.parse(quoteKey) as CheckoutRequest,
        shippingAddress,
        quoteId: quote.quoteId,
      });

      if (result.sessionUrl) {
        // Keep the basket when Stripe is cancelled or cannot be reached.
        // This ID is recovery context only; the success page still verifies payment.
        try {
          sessionStorage.setItem('latestOrderId', result.order._id);
          sessionStorage.setItem('pendingCheckout', JSON.stringify({ orderId: result.order._id, items }));
        } catch { /* storage is optional */ }
        window.location.href = result.sessionUrl;
      } else {
        throw new Error('Failed to create checkout session');
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error(error instanceof Error ? error.message : 'An error occurred during checkout');
      setQuoteResult(null);
      setQuoteRevision(value => value + 1);
      setIsSubmitting(false);
      closeConfirmModal();
    }
  };

  if (isAuthLoading || !isAuthenticated || items.length === 0) {
    return (
      <div className="min-h-screen pt-28 pb-16 bg-[#181818] flex justify-center items-center">
        <LogoLoadingSpinner width={160} />
      </div>
    );
  }

  return (
    <div lang={language} className="min-h-screen pt-28 pb-16 bg-[#181818]">
      {/* Noise texture overlay */}
      <div
        className="fixed inset-0 opacity-15 mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundSize: '150px',
          backgroundRepeat: 'repeat',
          zIndex: -1
        }}
      />

      <AnimatedSection animation="fadeIn" className="max-w-4xl mx-auto px-6">
        <div className="flex items-center mb-8">
          <div className="h-0.5 w-6 bg-[#B49B73]/30 mr-4" />
          <h1 className="gj-display-title mb-4"><AccentText text={t('checkout')} /></h1>
        </div>

        {hasGarment && <label className="mb-5 flex items-center gap-2 text-sm" htmlFor="checkout-language">
          <span>Language / ภาษา / Язык</span>
          <select id="checkout-language" className="min-h-11 rounded-control border border-[#B49B73]/50 bg-[#181818] px-3" value={language} onChange={event => setCheckoutLanguageChoice(checkoutLanguages.find(([code]) => code === event.currentTarget.value)?.[0] ?? 'en')}>
            {checkoutLanguages.map(([code, label]) => <option key={code} value={code} lang={code}>{label}</option>)}
          </select>
        </label>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left column - Order summary */}
          <div
            className="bg-[#181818]/70 backdrop-blur-sm p-8 min-w-0 rounded-box shadow-lg border border-[#7c4d33]/20 relative overflow-hidden"
            style={{ animation: 'fadeInSlide 0.5s ease-out forwards' }}
          >
            {/* Subtle glow effect at top */}
            <div
              className="absolute top-0 left-0 right-0 h-1 rounded-t-box overflow-hidden"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(180, 155, 115, 0.2), transparent)',
                animation: 'pulse 3s infinite'
              }}
            />

            <h2 className="text-2xl font-suisse-intl-mono text-[#F5F1E6] tracking-tight mb-6 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#B49B73] mr-2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {language === 'en' ? `Order Summary (${totalItems} ${totalItems === 1 ? 'item' : 'items'})` : `${t('summary')} (${totalItems})`}
            </h2>

            <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 mb-6 hide-scrollbar">
              {(quote?.orderItems.map(item => ({ ...item, productId: item.garment || item.product || '', price: item.unitMinor === undefined ? item.price : item.unitMinor / 100 })) || items).map((item, index) => (
                <div
                  key={cartItemKey(item)}
                  className="flex border-b border-[#7c4d33]/20 pb-6 last:border-0"
                  style={{ animation: `fadeInSlide ${0.5 + index * 0.1}s ease-out forwards` }}
                >
                  <div className="w-20 h-20 relative flex-shrink-0">
                    <Image
                      src={item.image || '/images/placeholder-product.jpg'}
                      alt={item.name || 'Product'}
                      fill
                      className="object-cover rounded-box"
                    />
                  </div>

                  <div className="ml-4 flex-1 min-w-0">
                    <div className="flex flex-wrap justify-between gap-2 mb-1">
                      <h3 className="font-suisse-intl text-[#F5F1E6]">{item.name || 'Product'}</h3>
                      <span className="text-[#B49B73] font-suisse-intl-mono">
                        {(!hasGarment || !!quote) && typeof item.price === 'number' && Number.isFinite(item.price)
                          ? `${money(item.price * item.quantity)}` : 'Loading price…'}
                      </span>
                    </div>

                    <div className="text-[#e3dcd4]/80 font-suisse-intl">
                      {(!hasGarment || !!quote) && typeof item.price === 'number' && Number.isFinite(item.price)
                        ? `${money(item.price)} × ${item.quantity}` : `Quantity: ${item.quantity}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#7c4d33]/30 pt-6 space-y-3">
              <div className="flex justify-between text-[#e3dcd4]/80 font-suisse-intl">
                <span>{t('subtotal')}</span>
                <span>{quote ? `${money(quote.subtotalCents / 100)}`
                  : catalogueSubtotal !== null ? `${money(catalogueSubtotal)}` : 'Loading prices…'}</span>
              </div>
              <div className="flex justify-between text-[#e3dcd4]/80 font-suisse-intl">
                <span>{pickup ? t('pickup') : <>Shipping to {destinationCountry}</>}</span>
                <span>{quote ? `${money(shippingCost)}` : missingColour ? 'Choose item colour' : hasShirt && !shirtSize ? 'Choose T-shirt size' : quoteError ? 'Unavailable' : 'Calculating…'}</span>
              </div>
              {quote && <p className="text-xs text-[#e3dcd4]/70">
                {quote.shipping.service}{quote.fulfillment ? (pickup ? ' · Pick up at Grandma Jazz, Kamala.' : ' · One charge for the whole order.') :
                  ` · ${((quote.shipping.packedWeightGrams || 0) / 1000).toFixed(3)} kg estimated packed weight, including ${quote.shipping.packagingGrams} g packing allowance. Charged once per order.`}
              </p>}
              {quoteError && <div role="alert" className="text-[#E67373] text-sm">
                {quoteError}
                <button type="button" className="gj-cta gj-cta--quiet gj-cta--compact ml-2" onClick={() => setQuoteRevision(value => value + 1)}>{t('retry')}</button>
                <Link href="/shipping/" className="block mt-2 text-[#B49B73] underline underline-offset-4">Shipping help and shop contact</Link>
              </div>}
              {appliedDiscount && (
                <div className="flex justify-between text-green-400 font-suisse-intl">
                  <span>Discount ({appliedDiscount.code})</span>
                  <span>-{money(appliedDiscount.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#F5F1E6] font-suisse-intl-mono text-lg pt-3 border-t border-[#7c4d33]/20">
                <span>{t('total')}</span>
                <span className="text-[#B49B73]">
                  {quote ? `${money(quote.totalCents / 100)}` : (hasGarment && !pickup && !shippingAddress.trim() ? 'Enter a Thailand delivery address' : 'Awaiting order total')}
                </span>
              </div>
            </div>
          </div>

          {/* Right column - Shipping and payment */}
          <div
            className="bg-[#181818]/70 backdrop-blur-sm p-8 min-w-0 rounded-box shadow-lg border border-[#7c4d33]/20 relative overflow-hidden"
            style={{ animation: 'fadeInSlide 0.6s ease-out forwards' }}
          >
            {/* Subtle glow effect at top */}
            <div
              className="absolute top-0 left-0 right-0 h-1 rounded-t-box overflow-hidden"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(180, 155, 115, 0.2), transparent)',
                animation: 'pulse 3s infinite'
              }}
            />

            <h2 className="gj-section-title mb-4"><AccentText text={language === 'en' ? 'Payment Details' : t('payment')} /></h2>

            {/* Customer info (read-only) */}
            <div className="space-y-4 mb-6">
              <div>
                <div className="text-[#B49B73] text-sm font-suisse-intl-mono mb-2 uppercase tracking-wider">{t('customer')}</div>
                <div className="text-[#F5F1E6] font-suisse-intl bg-[#181818]/50 p-3 rounded-box">
                  {`${user?.name || ''} ${user?.surname || ''}`}
                </div>
              </div>

              <div>
                <div className="text-[#B49B73] text-sm font-suisse-intl-mono mb-2 uppercase tracking-wider">{t('email')}</div>
                <div className="text-[#F5F1E6] font-suisse-intl bg-[#181818]/50 p-3 rounded-box">
                  {user?.email || ''}
                </div>
              </div>

              <div>
                <div className="text-[#B49B73] text-sm font-suisse-intl-mono mb-2 uppercase tracking-wider">{t('phone')}</div>
                <div className="text-[#F5F1E6] font-suisse-intl bg-[#181818]/50 p-3 rounded-box">
                  {user?.phone || ''}
                </div>
              </div>
            </div>

            {/* Discount Code */}
            <div className="mb-6">
              <label htmlFor="discount-code" className="block text-[#B49B73] text-sm font-suisse-intl-mono mb-2 uppercase tracking-wider">{language === 'en' ? 'Discount Code' : t('discountCode')}</label>
              {!selectedDiscountCode ? (
                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    id="discount-code"
                    maxLength={100}
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                    placeholder="Enter discount code"
                    className="bg-[#181818]/50 border border-[#7c4d33]/50 text-[#F5F1E6] rounded-box px-4 py-2.5 min-w-0 flex-1 focus:outline-none focus:ring-2 focus:ring-[#B49B73] transition duration-200 font-suisse-intl text-sm"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyDiscount();
                      }
                    }}
                  />
                  <Button
                    onClick={handleApplyDiscount}
                    disabled={isValidatingDiscount || !discountCode.trim()}
                    className="bg-[#B49B73] hover:bg-[#B49B73]/90 text-[#0A0A0A] font-suisse-intl-mono whitespace-nowrap"
                  >
                    {isValidatingDiscount ? 'Applying...' : t('apply')}
                  </Button>
                </div>
              ) : (
                <div role="status" className={`flex items-center justify-between gap-3 border rounded-box px-4 py-3 ${appliedDiscount ? "bg-green-500/10 border-green-500/30 text-green-400" : "border-[#B49B73]/40 text-[#e3dcd4]"}`}>
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                      <line x1="7" y1="7" x2="7.01" y2="7" />
                    </svg>
                    <span className="break-all font-suisse-intl-mono">{selectedDiscountCode}</span>
                    <span className="font-suisse-intl text-sm">
                      {appliedDiscount ? `-${money(appliedDiscount.discountAmount)} discount applied` : quoteError ? 'Discount not applied' : 'Checking discount…'}
                    </span>
                  </div>
                  <button
                    onClick={handleRemoveDiscount}
                    aria-label="Remove discount code"
                    className="text-red-400 hover:text-red-300 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {hasGarment && <div className="mb-6 space-y-3">
              <label className="block">{t('fulfillment')}
                <select className="ml-2 bg-[#181818] text-[#F5F1E6]" value={activeFulfillment} onChange={event => setFulfillment(event.currentTarget.value === 'cafe_pickup' ? 'cafe_pickup' : 'shipping')}>
                  {!pickupOnly && <option value="shipping">{t('shipping')}</option>}<option value="cafe_pickup">{t('pickup')}</option>
                </select>
              </label>
              <label className="block">{t('payIn')}
                <select className="ml-2 bg-[#181818] text-[#F5F1E6]" value={currency} onChange={event => setCurrencyChoice(pilotCurrencies.find(code => code === event.currentTarget.value) || 'THB')}>
                  {pilotCurrencies.map(code => <option value={code} key={code}>{code}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showRubleEstimate} onChange={event => setShowRubleEstimate(event.currentTarget.checked)} /> {t('rubleToggle')}</label>
              {showRubleEstimate && quote && <p role="status" className="text-sm text-[#e3dcd4]">{quote.rubleEstimate
                ? <>{t('rubleEstimate')}: {new Intl.NumberFormat(language, { style: 'currency', currency: 'RUB', currencyDisplay: 'code' }).format(quote.rubleEstimate.amountMinor / 100)}. {t('chargedIn')} {currency}.</>
                : t('rubleUnavailable')}</p>}
              {quote && currency !== 'THB' && <p className="text-xs text-[#e3dcd4]/70">{t('exchange')} {t('chargedIn')} {currency}.</p>}
            </div>}
            {/* Destination Country */}
            {!hasGarment && <div className="mb-6">
              <label htmlFor="shipping-country" className="block text-[#B49B73] text-sm font-suisse-intl-mono mb-2 uppercase tracking-wider">Destination Country</label>
              <select
                id="shipping-country"
                disabled={!countries.length || !!countriesError}
                value={destinationCountry}
                onChange={(e) => setDestinationCountry(e.target.value)}
                className="bg-[#181818]/50 border border-[#7c4d33]/50 text-[#F5F1E6] rounded-box px-4 py-3 w-full focus:outline-none focus:ring-2 focus:ring-[#B49B73] transition duration-200 font-suisse-intl text-sm"
              >
                {!countries.length && <option value="Thailand">{countriesError ? "Destinations unavailable" : "Loading destinations…"}</option>}
                {countries.map(country => (
                  <option key={country} value={country}>{country}</option>
                ))}
              </select>
              {countriesError && <p role="alert" className="mt-2 text-sm text-[#E67373]">
                {countriesError} <button type="button" className="gj-cta gj-cta--quiet gj-cta--compact" onClick={() => setQuoteRevision(value => value + 1)}>Retry destinations</button>
              </p>}
            </div>}

            {/* Shipping address */}
            {!pickup && <div className="mb-6">
              <label htmlFor="shipping-address" className="block text-[#B49B73] text-sm font-suisse-intl-mono mb-2 uppercase tracking-wider">{language === 'en' ? 'Shipping Address' : t('address')}</label>
              <textarea
                id="shipping-address"
                name="shipping-address"
                autoComplete="street-address"
                maxLength={2000}
                aria-invalid={!!addressError}
                aria-describedby={addressError ? "address-error" : undefined}
                value={shippingAddress}
                onChange={(e) => {
                  setShippingAddress(e.target.value);
                  if (addressError) setAddressError('');
                }}
                className={`bg-[#181818]/50 border text-[#F5F1E6] rounded-box px-4 py-3 w-full focus:outline-none focus:ring-2 focus:ring-[#B49B73] transition duration-200 font-suisse-intl text-sm min-h-[100px] ${
                  addressError ? 'border-[#E67373]' : 'border-[#7c4d33]/50'
                }`}
              />
              {addressError && (
                <p id="address-error" role="alert" className="mt-1 text-[#E67373] text-xs font-suisse-intl">
                  {addressError}
                </p>
              )}
            </div>}

            {items.filter(item => productColours[item.productId] && !item.colour).map(item => <div key={item.productId} className="mb-6">
              <label htmlFor={`colour-${item.productId}`} className="mb-2 block text-sm text-[#B49B73]">{item.name} colour</label>
              <select id={`colour-${item.productId}`} defaultValue="" onChange={event => setItemColour(item.productId, event.target.value)} required className="w-full min-h-11 bg-[#181818] border border-[#B49B73]/50 rounded-control px-4 py-3">
                <option value="">Choose a colour</option>{productColours[item.productId].map(option => <option key={option}>{option}</option>)}
              </select>
            </div>)}
            {hasShirt && <div className="mb-6">
              <label htmlFor="shirt-size" className="mb-2 block text-sm text-[#B49B73]">T-shirt size</label>
              <select id="shirt-size" value={shirtSize} onChange={event => { setShirtSize(event.target.value); setQuoteResult(null); setQuoteError(''); }} className="min-h-11 w-full rounded-control border border-[#B49B73]/50 bg-[#181818] px-4 py-3 text-[#F5F1E6]" required>
                <option value="">Choose a size</option>
                {['S', 'M', 'L', 'XL', 'XXL'].map(size => <option key={size} value={size}>{size}</option>)}
              </select>
              <p className="mt-2 text-xs text-[#F5F1E6]/65">This size applies to all T-shirts in this order. For a mix of sizes or help with fit, contact us before ordering.</p>
            </div>}

            {/* Buttons */}
            <div className="space-y-3 mt-8">
              <Button
                onClick={handleProceedToPayment}
                disabled={!quote || !!quoteError || !destinationAllowed || isSubmitting}
                fullWidth
                rounded="default"
                className="bg-[#B49B73] hover:bg-[#B49B73]/90 text-[#0A0A0A] font-suisse-intl-mono shadow-lg"
              >
                {language === 'en' ? 'Proceed to Payment' : t('proceed')}
              </Button>

              <Button
                variant="outline"
                onClick={() => router.push('/products/')}
                fullWidth
                rounded="default"
                className="border-[#B49B73]/50 hover:bg-[#B49B73]/10 hover:border-[#B49B73]"
              >
                {language === 'en' ? 'Continue Shopping' : t('continue')}
              </Button>
            </div>

            {/* Payment info */}
            <div className="mt-6 text-center text-[#e3dcd4]/60 text-xs font-suisse-intl">
              <p>{t('security')}</p>
              <p className="mt-2">
                By proceeding, you agree to our <Link href="/terms/" className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">shopping terms</Link>. Read our <Link href="/returns/" className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">returns policy</Link> and <Link href="/privacy/" className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">privacy notice</Link>.
              </p>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[10001] p-4"
          style={{ animation: 'fadeIn 0.2s ease-out forwards' }}
          onClick={closeConfirmModal}
        >
          <div
            ref={confirmDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-confirmation-title"
            aria-describedby="checkout-confirmation-summary"
            tabIndex={-1}
            className="max-h-[calc(100dvh-2rem)] overflow-auto bg-[#181818] border border-[#B49B73]/30 rounded-box p-8 max-w-lg w-full shadow-2xl"
            style={{ animation: 'scaleIn 0.3s ease-out forwards' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grandma Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-[#B49B73]/10 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#B49B73]">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            </div>

            {/* Title */}
            <h3 id="checkout-confirmation-title" className="text-2xl font-editorial-ultralight text-[#B49B73] text-center mb-2">
              Grandma Says
            </h3>

            {/* Message */}
            <p id="checkout-confirmation-summary" className="text-[#F5F1E6] text-center font-suisse-intl mb-8 leading-relaxed">
              {pickup ? 'Check your items and café pickup total before paying.' : 'Check your items, address and delivery total before paying.'} You can notify us of a change-of-mind return within 14 days of delivery; your legal rights for wrong, damaged or faulty items always apply.
            </p>

            {quote && <p className="text-center text-[#B49B73] mb-4">Total: {money(quote.totalCents / 100)}</p>}
            {/* Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                fullWidth
                rounded="default"
                onClick={confirmCheckout}
                loading={isSubmitting}
                disabled={!quote || !!quoteError || !destinationAllowed || isSubmitting}
                className="bg-[#B49B73] hover:bg-[#B49B73]/90 text-[#0A0A0A] font-suisse-intl-mono"
              >
                {isSubmitting ? t('processing') : language === 'en' ? 'OK, I Understand' : t('confirm')}
              </Button>

              <Button
                fullWidth
                variant="outline"
                rounded="default"
                onClick={closeConfirmModal}
                disabled={isSubmitting}
                className="border-[#7c4d33]/50 hover:bg-[#7c4d33]/10 text-[#e3dcd4]"
              >
                {language === 'en' ? 'Let Me Check Again' : t('cancel')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CSS ซ่อน scrollbar */}
      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
