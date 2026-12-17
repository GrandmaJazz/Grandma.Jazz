import PlatformPublicationFrame from '@/components/PlatformPublicationFrame';
import { getPublishedEvent } from '@/lib/publishedEvents';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { eventShareImage, publishedEventSchema, quizDiscovery } from '@/lib/eventSeo';
import { SITE_URL, serializeJsonLd } from '@/lib/structuredData';
import { eventRoute } from '@/lib/publicationRoutes';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ path: string[] }> };
async function details(params: Props['params']) {
  const { path } = await params;
  const route = eventRoute(path);
  if (!route) notFound();
  const event = await getPublishedEvent(route.slug);
  if (!event) notFound();
  return { route, event, discovery: quizDiscovery(event) };
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { route, event, discovery } = await details(params);
  const title = discovery?.title || event.title;
  const description = discovery?.description || event.subtitle || 'Events and gatherings at Grandma Jazz, Kamala, Phuket.';
  const image = eventShareImage(event, route.registration ? null : discovery);
  return {
    title, description,
    alternates: { canonical: route.canonical },
    openGraph: { title, description, url: `${SITE_URL}${route.canonical}`, type: 'website', images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
    // Keep past quiz links working without letting them compete with the next date.
    ...(route.registration || discovery?.past ? { robots: { index: false, follow: true } } : {}),
  };
}
export default async function EventPublication({ params }: Props) {
  const { route, event, discovery } = await details(params);
  const pastQuizNotice = !route.registration && discovery?.past ? (
    <aside aria-label="Past quiz" className="flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-[#B49B73]/40 px-4 py-2 text-center text-sm text-[#e3dcd4]">
      <span>This quiz has already happened.</span>
      <Link href="/events/" className="inline-flex min-h-9 items-center text-[#E5CB9B] underline underline-offset-4">See upcoming quiz dates</Link>
    </aside>
  ) : undefined;
  return <>
    {!route.registration && !discovery?.past && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(publishedEventSchema(event)) }} />}
    <div className="sr-only">
      <h1>{discovery?.title || event.title}</h1>
      <p>{discovery?.description || event.subtitle}</p>
      <time dateTime={event.startsAt}>{event.startsAt}</time>
      <p>{event.venueName || 'Grandma Jazz, Kamala, Phuket'}</p>
    </div>
    <PlatformPublicationFrame section="events" topNotice={pastQuizNotice} />
  </>;
}
