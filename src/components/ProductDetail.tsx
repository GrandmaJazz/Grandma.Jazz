//src/app/products/[id]/page.tsx

'use client';

import CarouselSpeedControl from './CarouselSpeedControl';
import { AccentText } from '@/components/AccentText';


import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { AnimatedSection } from '@/components/AnimatedSection';
import { Button } from '@/components/ui/Button';
import Image from '@/components/ResponsiveImage';
import { toast } from 'react-hot-toast';
import { formatPrice } from '@/utils/helpers';
import { ProductGrid } from '@/components/ProductGrid';
import Link from 'next/link';

import type { SeoProduct } from '@/lib/productSeo';
import { trackViewItem } from '@/lib/ecommerceAnalytics';
import { PRIVACY_EVENT } from '@/lib/privacyChoices';
import { productColours, productImageIndex, SHIRT_ID, SHIRT_COLOURS, SHIRT_SIZES, shirtStock, shirtVariant, type ShirtColour, type ShirtSize } from '@/lib/productOptions';
import { getProductFacts, productEnquiryHref } from '@/lib/productFacts';

export default function ProductDetail({ product, relatedProducts }: {
  product: SeoProduct;
  relatedProducts: SeoProduct[];
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [displayedImage, setDisplayedImage] = useState(0);
  const colours = productColours[product._id];
  const [colour, setColour] = useState(colours?.[0] || '');
  const isShirt = product._id === SHIRT_ID;
  const variants = shirtStock(product.shirtAvailableVariants);
  const [shirtColour, setShirtColour] = useState<ShirtColour>(() =>
    SHIRT_COLOURS.find(option => variants.some(variant => variant.startsWith(option + ':'))) ?? 'Black');
  const [shirtSize, setShirtSize] = useState<ShirtSize>();
  const soldOut = product.isOutOfStock || (isShirt && variants.length === 0);
  const sizeAvailable = (size: ShirtSize) => !soldOut && variants.includes(shirtVariant(shirtColour, size));
  const variantReady = shirtSize !== undefined && sizeAvailable(shirtSize);
  const facts = getProductFacts(product._id);
  const requiresSizeSelection = facts?.requiresSizeSelection === true;
  const photoRail = useRef<HTMLDivElement>(null);
  const [photosOverflow, setPhotosOverflow] = useState(false);
  const photoPosition = useRef(0);
  const lastPhotoScroll = useRef(0);
  useEffect(() => {
    const rail = photoRail.current;
    if (!rail) { setPhotosOverflow(false); return; }
    const measure = () => setPhotosOverflow(rail.scrollWidth > rail.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    measure();
    return () => observer.disconnect();
  }, [product.images.length]);
  const browsePhotos = (distance: number) => {
    const rail = photoRail.current;
    if (!rail || !distance) return;
    if (rail.scrollLeft !== lastPhotoScroll.current) photoPosition.current = rail.scrollLeft;
    photoPosition.current = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, photoPosition.current + distance));
    rail.scrollLeft = photoPosition.current;
    lastPhotoScroll.current = rail.scrollLeft;
  };
  const viewedProduct = useRef<string | null>(null);
  useEffect(() => {
    const trackCurrentView = () => {
      if (viewedProduct.current !== product._id && trackViewItem(product)) viewedProduct.current = product._id;
    };
    trackCurrentView();
    window.addEventListener(PRIVACY_EVENT, trackCurrentView);
    return () => window.removeEventListener(PRIVACY_EVENT, trackCurrentView);
  }, [product]);

  const handleAddToCart = () => {
    if (!product) return;
    
    if (soldOut) {
      toast.error('Sorry, this product is out of stock');
      return;
    }
    
    if (isShirt && !variantReady) return;
    const selectedColour = isShirt ? shirtColour : colours ? colour : undefined;
    addItem(product._id, quantity, {
      name: product.name, price: product.price,
      image: product.images[productImageIndex(product._id, selectedColour)] || product.images[0],
      ...(selectedColour ? { colour: selectedColour } : {}),
      ...(isShirt && shirtSize ? { size: shirtSize } : {}),
    });
  };
  
  return (
    <div className="min-h-screen pt-28 pb-16 bg-[#181818]">
      <AnimatedSection animation="fadeIn" className="max-w-6xl mx-auto px-4">
        {/* Breadcrumb */}
        <div className="mb-6 text-[#e3dcd4] text-sm">
          <Link href="/products/" className="hover:text-[#B49B73] transition-colors">
            Products
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#7c4d33]">{product.name}</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            <div className="aspect-square relative rounded-box overflow-hidden bg-[#181818] border border-[#7c4d33]/30">
              <Image
                src={product.images[displayedImage] || '/images/placeholder-product.jpg'}
                alt={product.name}
                fill
                className="object-contain"
                sizes="(max-width: 767px) calc(100vw - 32px), 560px"
                priority
              />
              
              {selectedImage !== displayedImage && <Image key={selectedImage}
                src={product.images[selectedImage]} alt="" fill loading="eager"
                sizes="(max-width: 767px) calc(100vw - 32px), 560px"
                className="object-contain opacity-0" onLoad={() => setDisplayedImage(selectedImage)}
                onError={() => { setSelectedImage(displayedImage); toast.error('This photo could not load. Please try again.'); }} />}
              {/* Noise texture overlay */}
              <div 
                className="absolute inset-0 opacity-10 mix-blend-overlay pointer-events-none"
                style={{
                  backgroundImage: 'url(/images/grain.png)',
                  backgroundSize: '150px',
                  backgroundRepeat: 'repeat'
                }}
              />
              
              {soldOut && (
                <div className="absolute inset-0 bg-[#181818] bg-opacity-60 flex items-center justify-center">
                  <span className="bg-[#181818] px-6 py-2 text-[#E67373] uppercase text-lg font-suisse-intl-mono border border-[#E67373] rounded-full">
                    Sold Out
                  </span>
                </div>
              )}
              
              {/* Featured badge - positioned at top left */}
              {product.isFeatured && !soldOut && (
                <div className="absolute top-4 left-4 z-10">
                  <span className="bg-[#B49B73] px-4 py-1 text-[#0A0A0A] text-sm font-bold uppercase font-suisse-intl-mono rounded-full">
                    Featured
                  </span>
                </div>
              )}
            </div>
            
            {/* Thumbnail Images */}
            {product.images.length > 1 && (
              <>
              <div ref={photoRail} className="flex gap-3 overflow-x-auto py-0.5" aria-label="Product views">
                {product.images.map((image, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View ${index + 1} of ${product.name}`}
                    aria-pressed={selectedImage === index}
                    className={`w-20 h-20 p-0.5 rounded-control border-[1.5px] flex-shrink-0 transition-[border-color,opacity] duration-200 focus-visible:outline-none focus-visible:border-[#F5F1E6] ${
                      selectedImage === index 
                        ? 'border-[#B49B73] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100 hover:border-[#F5F1E6]/30'
                    }`}
                  >
                    <span className="relative block w-full h-full overflow-hidden rounded-[5px]">
                    <Image
                      src={image || '/images/placeholder-product.jpg'}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                    </span>
                  </button>
                ))}
              </div>
              {photosOverflow && <CarouselSpeedControl
                name="Browse product photos"
                onDrive={(speed, seconds) => browsePhotos(speed * 650 * seconds)}
                onStep={direction => browsePhotos(direction * 92)}
              />}
              </>
            )}
          </div>
          
          {/* Product Info */}
          <div className="text-[#F5F1E6]">
            <h1 className="gj-display-title mb-2"><AccentText text={product.name} /></h1>
            <div className="text-2xl font-suisse-intl-mono text-[#B49B73] mb-6">${formatPrice(product.price)} <span className="text-sm">USD</span></div>
            
            {/* Category badge */}
            <div className="mb-6">
              <span className="inline-block bg-[#7c4d33]/20 text-[#e3dcd4] px-3 py-1 rounded-full text-sm font-suisse-intl-mono">
                {product.category}
              </span>
            </div>
            
            <div className="gj-section-copy max-w-none mb-6">
              <p>{product.description}</p>
            </div>

            {facts && (
              <div className="mb-8 border-y border-[#F5F1E6]/20 py-5 text-sm leading-relaxed">
                {facts.details.length > 0 && (
                  <dl className="space-y-2">
                    {facts.details.map(({ label, value }) => (
                      <div key={label} className="flex flex-wrap gap-x-3">
                        <dt className="text-[#F5F1E6]/65">{label}</dt>
                        <dd className="text-[#F5F1E6]">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {facts.beforeOrdering && (
                  <p className={facts.details.length > 0 ? 'mt-4 text-[#F5F1E6]/75' : 'text-[#F5F1E6]/75'}>
                    {facts.beforeOrdering}{' '}
                    <a href={productEnquiryHref(product.name, requiresSizeSelection)} className="text-[#B49B73] underline underline-offset-4">{requiresSizeSelection ? 'Ask about size' : 'Ask about this product'}</a>
                  </p>
                )}
              </div>
            )}
            
            {/* Stock status */}
            <div className="mb-6">
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-suisse-intl-mono ${
                soldOut
                  ? 'bg-[#E67373]/20 text-[#E67373]' 
                  : 'bg-[#7EB47E]/20 text-[#7EB47E]'
              }`}>
                {soldOut ? 'Sold out' : 'In stock'}
              </span>
            </div>
            
            {isShirt && <div className="mb-6 space-y-4">
              <fieldset>
                <legend className="mb-2 font-suisse-intl-mono text-sm">Colour</legend>
                <div className="flex flex-wrap gap-2">
                  {SHIRT_COLOURS.map(option => {
                    const available = !soldOut && variants.some(variant => variant.startsWith(option + ':'));
                    return <button key={option} type="button" aria-pressed={shirtColour === option}
                      onClick={() => {
                        setShirtColour(option);
                        setShirtSize(undefined);
                        const index = productImageIndex(product._id, option);
                        if (product.images[index]) setSelectedImage(index);
                      }}
                      className={`min-h-11 rounded-control border px-3 py-2 text-sm ${shirtColour === option ? 'border-[#B49B73] bg-[#B49B73]/10' : 'border-[#F5F1E6]/25'}`}>
                      {option}{available ? '' : ' · Sold out'}
                    </button>;
                  })}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 font-suisse-intl-mono text-sm">Size</legend>
                <div className="flex flex-wrap gap-2">
                  {SHIRT_SIZES.map(size => <button key={size} type="button" disabled={!sizeAvailable(size)}
                    aria-pressed={shirtSize === size} aria-label={sizeAvailable(size) ? size : `${size} sold out`}
                    onClick={() => {
                      setShirtSize(size);
                      const index = productImageIndex(product._id, shirtColour);
                      if (product.images[index]) setSelectedImage(index);
                    }}
                    className={`min-h-11 min-w-11 rounded-control border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-55 disabled:line-through ${shirtSize === size ? 'border-[#B49B73] bg-[#B49B73]/10' : 'border-[#F5F1E6]/25'}`}>
                    {size}
                  </button>)}
                </div>
                <p className="mt-2 text-sm text-[#F5F1E6]/65" aria-live="polite">
                  {soldOut || !variants.some(variant => variant.startsWith(shirtColour + ':')) ? `${shirtColour} is sold out in every size.` :
                    variantReady ? `${shirtColour} / ${shirtSize} selected.` : 'Pick an available size. Crossed-out sizes are sold out.'}
                </p>
              </fieldset>
            </div>}

            {colours && <fieldset className="mb-6">
              <legend className="mb-3 font-suisse-intl-mono text-sm">Colour: {colour}</legend>
              <div className="flex flex-wrap gap-2">{colours.map((option, index) => <button key={option} type="button"
                aria-pressed={colour === option} onClick={() => { setColour(option); setSelectedImage(index); }}
                className="gj-cta gj-cta--compact">{option}</button>)}</div>
            </fieldset>}
            {/* Quantity Selector */}
            <div className="mb-6">
              <label className="block text-sm font-suisse-intl-mono uppercase mb-2 text-[#e3dcd4]">Quantity</label>
              <div className="flex">
                <button 
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={soldOut}
                  className="w-10 h-10 flex items-center justify-center border border-[#7c4d33]/50 text-[#e3dcd4] hover:border-[#B49B73] hover:text-[#B49B73] rounded-l-control transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  -
                </button>
                <div className="w-14 h-10 flex items-center justify-center border-t border-b border-[#7c4d33]/50 text-[#F5F1E6]">
                  {quantity}
                </div>
                <button 
                  aria-label="Increase quantity"
                  onClick={() => setQuantity(Math.min(99, quantity + 1))}
                  disabled={soldOut}
                  className="w-10 h-10 flex items-center justify-center border border-[#7c4d33]/50 text-[#e3dcd4] hover:border-[#B49B73] hover:text-[#B49B73] rounded-r-control transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>
            
            {/* Add to Cart Button */}
            <div className="space-y-3">
              <Button
                onClick={handleAddToCart}
                fullWidth
                rounded="default"
                disabled={soldOut || (isShirt && !variantReady)}
                className="mb-4"
              >
                {soldOut ? 'Sold out' : isShirt && !variantReady ? (variants.some(variant => variant.startsWith(shirtColour + ':')) ? 'Choose a size' : 'Choose another colour') : 'Add to Cart'}
              </Button>
              
              <Button
                onClick={() => router.push('/products/')}
                variant="secondary"
                fullWidth
                rounded="default"
              >
                Continue Shopping
              </Button>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-[#F5F1E6]/65">
              Delivery is quoted for your destination at checkout.{' '}
              <Link href="/shipping/" className="text-[#B49B73] underline underline-offset-4">Ordering from abroad or need help?</Link>
            </p>
          </div>
        </div>
      </AnimatedSection>
      
      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-16">
          <ProductGrid 
            products={relatedProducts}
            title="You Might Also Like"
          />
        </div>
      )}
    </div>
  );
}

