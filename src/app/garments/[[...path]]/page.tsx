import { FitSizingLabel, FitSizingNote } from '../../../../shared/site/GarmentsFitSizingNote';
import { GarmentsPickupDetails, garmentsPickup } from '../../../../shared/site/GarmentsPickup';
import PlatformPublicationFrame from '@/components/PlatformPublicationFrame';
import type { Metadata } from 'next';
import { sectionIconMetadata } from '@/lib/sectionIcons';
import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getGarmentsEditions, garmentsDescription, garmentsEditionSchema } from '@/lib/garmentsSeo';
import { garmentsRoute } from '@/lib/publicationRoutes';
import { SITE_URL, serializeJsonLd } from '@/lib/structuredData';

export const revalidate = 30;
type Props = { params: Promise<{ path?: string[] }> };

async function publication(params: Props['params']) {
  const { path } = await params;
  const route = garmentsRoute(path);
  if (!route) notFound();
  const editions = await getGarmentsEditions(route.archive, route.slug || undefined);
  const edition = route.slug ? editions.find(issue => issue.slug === route.slug) : undefined;
  if (route.slug && !edition) notFound();
  return { route, editions, edition };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { route, edition } = await publication(params);
  const title = edition ? `${edition.title} — Garments` : route.archive ? 'Garments Archive' : 'Garments';
  const description = garmentsDescription(edition);
  const url = `${SITE_URL}${route.canonical}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title: `${title} | Grandma Jazz`, description, url, type: 'website', images: [{ url: edition?.cover.image || '/images/og-image.jpg', alt: edition?.cover.alt || title }] },
    twitter: { card: 'summary_large_image', title, description, images: [edition?.cover.image || '/images/og-image.jpg'] },
    // The outer document owns tab, favourite and install icons.
    ...sectionIconMetadata(true),
  };
}

async function PublicationDetails({ params }: Props) {
  const { route, editions, edition } = await publication(params);
  const pickup = edition && garmentsPickup(edition);
  const schema = edition ? garmentsEditionSchema(edition) : {
    '@context': 'https://schema.org', '@type': 'CollectionPage',
    name: route.archive ? 'Garments Archive' : 'Garments',
    url: `${SITE_URL}${route.canonical}`, description: garmentsDescription(),
    mainEntity: { '@type': 'ItemList', itemListElement: editions.map((issue, index) => ({
      '@type': 'ListItem', position: index + 1, name: issue.title, url: `${SITE_URL}/garments/${issue.slug}/`,
    })) },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
    {/* The canvas reader displays these same editions visually. Keep its public
        titles and links available to assistive technology and HTML crawlers. */}
    <section className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:z-50 focus-within:bg-black focus-within:p-6" aria-label="Garments publication details">
      <h1>{edition?.title || (route.archive ? 'Garments Archive' : 'Garments — vintage, upcycled and uniquely found')}</h1>
      <p>{garmentsDescription(edition)}</p>
      {edition ? <>
        {edition.publicationDate && <p>Published <time dateTime={edition.publicationDate}>{edition.publicationDate}</time></p>}
        {[edition.cover, ...(edition.pages || [])].map((page, index) => page.text ? <p key={index}>{page.text}</p> : null)}
      </> : <nav aria-label="Garments editions"><ul>{editions.map(issue => <li key={issue.slug}><Link href={`/garments/${issue.slug}/`}>{issue.title}</Link></li>)}</ul></nav>}
      {edition && pickup && <div className="my-3 space-y-2 [&_.garments-pickup-price]:text-3xl [&_.garments-pickup-price]:font-bold [&_.garments-pickup-price]:text-[#b49b73] [&_.garments-pickup-accent]:text-[#b49b73] [&_.garments-pickup-profile]:block [&_.garments-pickup-profile]:underline"><GarmentsPickupDetails {...pickup} issueNumber={edition.issueNumber} /></div>}
      <details className="my-3">
        <summary><FitSizingLabel /></summary>
        <FitSizingNote className="space-y-2 [&_a]:block [&_a]:underline" />
      </details>
      <nav aria-label="Explore Grandma Jazz">
        <Link href="/garments/">Garments newsstand</Link>{' · '}
        <Link href="/garments/archive/">Earlier editions</Link>{' · '}
        <Link href="/products/">Shop Grandma Jazz</Link>{' · '}
        <Link href="/visit/">Visit us in Kamala, Phuket</Link>
      </nav>
    </section>
  </>;
}

export default async function GarmentsPublication({ params }: Props) {
  const { path } = await params;
  const route = garmentsRoute(path);
  if (!route) notFound();
  // Preserve real 404 responses for direct edition links before streaming.
  if (route.slug) await publication(params);
  return <>
    <Suspense fallback={null}><PublicationDetails params={params} /></Suspense>
    <PlatformPublicationFrame section="garments" />
  </>;
}
