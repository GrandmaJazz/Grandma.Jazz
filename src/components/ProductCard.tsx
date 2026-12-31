//src/components/ProductCard.tsx
'use client';

import type { SiteLanguage } from '../../shared/site/siteLocale';
import { fillCopy } from '../../shared/site/homeLocale';
import { homeUiCopy } from '@/lib/homeUiLocale';
import Image from '@/components/ResponsiveImage';
import { CounterProductPhoto } from '@/components/CounterProductPhoto';
import Link from 'next/link';
import { useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { formatPrice } from '@/utils/helpers';
import { Button } from '@/components/ui/Button';
import { toast } from 'react-hot-toast';
import { productColours, SHIRT_ID } from '@/lib/productOptions';
import { getProductFacts } from '@/lib/productFacts';

interface ProductProps {
  _id: string;
  name: string;
  price: number;
  images: string[];
  description: string;
  isOutOfStock: boolean;
  isFeatured: boolean;
  language?: SiteLanguage;
  priority?: boolean;
  eagerImage?: boolean;
  deferLinkPrefetch?: boolean;
  counter?: boolean;
}

export function ProductCard({ _id, name, price, images, description, isOutOfStock, isFeatured, priority = false, eagerImage = false, deferLinkPrefetch = false, language = 'en', counter = false }: ProductProps) {
  const strings = homeUiCopy(language);
  const [isHovered, setIsHovered] = useState(false);
  const [previewRequested, setPreviewRequested] = useState(false);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const primarySource = images[0] || '/images/placeholder-product.jpg';
  const { addItem } = useCart();
  const Photo = counter ? CounterProductPhoto : Image;
  const requiresColourSelection = _id === SHIRT_ID || !!productColours[_id];
  const requiresSizeSelection = getProductFacts(_id)?.requiresSizeSelection === true;
  
  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isOutOfStock) {
      toast.error(fillCopy(strings.outOfStock, { name }));
      return;
    }
    
    // ใช้ addItem แบบใหม่ที่รับเฉพาะ productId และ quantity
    addItem(_id, 1, { name, price, image: images[0] });
  };

  // Counter cards share the same add and option-selection behavior as every
  // other product card, but put the action below the photograph.
  const requiresOptions = requiresSizeSelection || requiresColourSelection;
  const optionLabel = _id === SHIRT_ID
    ? (counter ? 'Size & colour' : strings.sizeColour)
    : requiresColourSelection ? strings.colour : (counter ? 'Size & details' : strings.size);
  const purchaseAction = requiresOptions && !isOutOfStock ? (
    <Link href={`/products/${_id}/`} prefetch={deferLinkPrefetch ? false : undefined} className="gj-cta gj-cta--compact w-full" aria-label={counter ? `${optionLabel}: ${name}` : undefined}>{optionLabel}</Link>
  ) : <Button
    onClick={handleAddToCart}
    fullWidth
    size="sm"
    rounded="default"
    disabled={isOutOfStock}
    aria-label={counter ? `${isOutOfStock ? strings.sold : strings.add}: ${name}` : undefined}
  >{isOutOfStock ? strings.sold : strings.add}</Button>;

  // Check if there's a second image for crossfade effect
  const hasSecondImage = images.length > 1;
  
  return (
    <div
      className={`group block relative${counter ? " gj-counter-card" : ""}`}
      onPointerEnter={event => { if (event.pointerType === 'mouse' && window.matchMedia('(min-width: 768px) and (hover: hover)').matches) { setPreviewRequested(true); setIsHovered(true); } }}
      onMouseLeave={() => setIsHovered(false)}
      onPointerDown={event => {
        if (event.isPrimary && event.button === 0 && (event.target as Element).closest('a, button:not(:disabled)')) {
          event.currentTarget.dataset.pressed = 'true';
        }
      }}
      onPointerUp={event => { delete event.currentTarget.dataset.pressed; }}
      onPointerCancel={event => { delete event.currentTarget.dataset.pressed; }}
      onPointerLeave={event => { delete event.currentTarget.dataset.pressed; }}
    >
      <div className={`relative overflow-hidden rounded-box bg-[#181818] gj-card-frame gj-product-frame transition-[transform,border-color,box-shadow] duration-300 ease-out motion-safe:hover:-translate-y-1 motion-reduce:transition-none${counter ? " gj-counter-card-frame" : ""}`}>
        {/* Product Image */}
        <div className={`relative aspect-square overflow-hidden${counter ? " gj-counter-image" : ""}`}>
        <Link href={`/products/${_id}/`} prefetch={deferLinkPrefetch ? false : undefined} aria-label={fillCopy(strings.view, { name })} className="absolute inset-0 z-10 rounded-box focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B49B73]" />

          {/* First Image (Always visible, fades out on hover if second image exists) */}
          {failedSource === primarySource ? <div role="img" aria-label={fillCopy(strings.missing, { name })} className="absolute inset-0 flex items-center justify-center px-5 text-center text-sm text-[#F5F1E6]/60">{strings.image}</div> : <Photo
            key={primarySource}
            src={primarySource}
            alt={name}
            fill
            sizes="(max-width: 639px) 50vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 320px"
            priority={priority}
            loading={eagerImage ? 'eager' : undefined}
            onError={() => setFailedSource(primarySource)}
            className={`${counter ? "object-contain" : "object-cover"} transition-opacity duration-500 ${
              hasSecondImage && isHovered && previewLoaded ? 'opacity-0' : 'opacity-100'
            }`}
          />}
          
          {/* Second Image (Only visible on hover if it exists) */}
          {hasSecondImage && previewRequested && (
            <Photo
              src={images[1]}
              alt={fillCopy(strings.alternate, { name })}
              fill
              loading="eager"
              sizes="(max-width: 1023px) 50vw, 320px"
              onLoad={() => setPreviewLoaded(true)}
              className={`${counter ? "object-contain" : "object-cover"} transition-opacity duration-500 ${
                isHovered && previewLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
          
          {/* Noise texture overlay */}
          {!counter && <div
            className="absolute inset-0 opacity-10 mix-blend-overlay pointer-events-none"
            style={{
              backgroundImage: 'url(/images/grain.png)',
              backgroundSize: '150px',
              backgroundRepeat: 'repeat'
            }}
          />}
          
          {/* Out of stock overlay */}
          {!counter && isOutOfStock && (
            <div className="absolute inset-0 bg-[#181818] bg-opacity-60 flex items-center justify-center z-20">
              <span className="bg-[#181818] px-4 py-2 text-[#E67373] uppercase text-sm font-suisse-intl-mono border border-[#E67373] rounded-control">
                {strings.sold}
              </span>
            </div>
          )}
          
          {/* Featured badge - positioned at top left */}
          {!counter && isFeatured && !isOutOfStock && (
            <div className="absolute top-3 left-3 z-10">
              <span className="bg-[#B49B73] px-3 py-1 text-[#0A0A0A] text-xs font-bold uppercase font-suisse-intl-mono rounded-control">
                {strings.featured}
              </span>
            </div>
          )}

          {/* Image indicator dots (show only if multiple images) */}
          {hasSecondImage && (
            <div className={`absolute top-3 right-3 z-10 space-x-1 ${counter ? "hidden md:flex pointer-events-none" : "flex"}`}>
              <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                !isHovered ? 'bg-[#B49B73]' : 'bg-[#B49B73]/40'
              }`} />
              <div className={`w-2 h-2 rounded-full transition-all duration-300 ${
                isHovered ? 'bg-[#B49B73]' : 'bg-[#B49B73]/40'
              }`} />
            </div>
          )}
          
          {/* The original hover action remains on the homepage/related cards. */}
          {!counter && <div
            className={`absolute bottom-0 left-0 right-0 p-3 sm:p-4 bg-gradient-to-t from-[#0A0A0A] to-transparent transition-opacity duration-300 z-20 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 ${isOutOfStock ? 'pointer-events-none' : ''}`}
          >
            {purchaseAction}
          </div>}
        </div>

        {/* Product Info */}
        <Link href={`/products/${_id}/`} prefetch={deferLinkPrefetch ? false : undefined} className={counter ? "gj-counter-info" : "block p-4"}>
          <h3 className={counter ? "gj-counter-product-name line-clamp-2" : "font-suisse-intl font-medium text-[#F5F1E6] text-lg mb-1 line-clamp-1"}>{name}</h3>
          <p className={counter ? "gj-counter-price" : "font-suisse-intl-mono text-[#B49B73]"}>${formatPrice(price)} <span className="text-xs">USD</span></p>
          {counter && <p className="gj-counter-stock">
            <span data-sold={isOutOfStock}>{isOutOfStock ? strings.sold : _id === SHIRT_ID ? 'Stock by size' : 'In stock'}</span>
            {isFeatured && !isOutOfStock && <span className="gj-counter-featured">{strings.featured}</span>}
          </p>}
        </Link>
        {counter && <div className="gj-counter-purchase">{purchaseAction}</div>}
      </div>
    </div>
  );
}
