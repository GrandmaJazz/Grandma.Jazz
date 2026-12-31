// src/app/products/page.tsx
//
// Server-rendered, same pattern as /blogs. Every product name, price and
// /products/<id> link is in the HTML on first paint.
//
// Before this rebuild the page was 'use client' and fetched on mount, so the
// raw HTML Google received was ~50 words with zero internal links — the
// weakest indexed page on the site and the next Soft 404 waiting to happen.
// Category filtering now happens in memory in ProductsBrowser, so tapping a
// tab is instant instead of a round trip.

import Link from 'next/link';
import { ProductsBrowser, type BrowsableProduct } from '@/components/ProductsBrowser';
import { AnimatedSection } from '@/components/AnimatedSection';
import { CounterMusicInvitation } from '@/components/CounterMusicInvitation';
import './counter.css';
import Contact from '@/components/Contact';
import { serializeJsonLd } from '@/lib/structuredData';

export const revalidate = 300;

const SITE = 'https://www.grandmajazz.com';

async function getProducts(): Promise<BrowsableProduct[]> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/products`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.products ?? []) as BrowsableProduct[];
  } catch (error) {
    console.error('Products: could not fetch products', error);
    return [];
  }
}

const breadcrumbJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
    { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE}/products/` },
  ],
});

function itemListJsonLd(products: BrowsableProduct[]) {
  return serializeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Grandma Jazz shop',
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      url: `${SITE}/products/${p._id}/`,
    })),
  });
}

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />
      {products.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: itemListJsonLd(products) }}
        />
      )}

      <div className="gj-counter min-h-screen">
        <header className="gj-counter-intro">
          <h1 className="gj-display-title">The <span className="gj-title-accent">counter.</span></h1>
          <div className="gj-counter-intro-line">
            <p>Made to be kept.</p>
            <CounterMusicInvitation />
          </div>
        </header>

        <ProductsBrowser products={products} />

        {/* Intro copy — real words on the page, for people and for Google */}
        <AnimatedSection animation="fadeIn" className="gj-counter-story px-4 relative">
          <div className="gj-section-copy max-w-3xl mx-auto">
            <p>
              Everything here is <strong className="gj-copy-highlight">made to be kept</strong>. Bamboo holders hand-carved by family in Thailand,
              grinders and trays that outlast the thing they replaced, Phuket-roasted coffee,
              and upcycled garments given a second life. No plastic in the packaging — not a
              wrapper, not a window, not a bag.
            </p>
            <p>
              Prices are in USD. For overseas orders,{' '}
              <Link href="/shipping/" className="text-[#B49B73] underline underline-offset-4 hover:text-[#e3dcd4] transition-colors duration-200">check delivery and shopping help</Link>.
              {' '}Everything here is also on the shelf at the café in Kamala.
              If you&apos;d rather see it first, come up the hill — our{' '}
              <Link href="/blogs/visiting-grandma-jazz-a-guide-to-finding-us/" className="text-[#B49B73] underline underline-offset-4 hover:text-[#e3dcd4] transition-colors duration-200">
                guide to finding us
              </Link>{' '}
              has directions, and there&apos;s a{' '}
              <Link href="/events/" className="text-[#B49B73] underline underline-offset-4 hover:text-[#e3dcd4] transition-colors duration-200">
                quiz night every Saturday
              </Link>{' '}
              if you want an excuse. More on why we do it this way in the{' '}
              <Link href="/blogs/" className="text-[#B49B73] underline underline-offset-4 hover:text-[#e3dcd4] transition-colors duration-200">
                journal
              </Link>
              .
            </p>
          </div>
        </AnimatedSection>

      </div>
      <Contact />
    </>
  );
}

