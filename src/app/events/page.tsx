// src/app/events/page.tsx
//
// Server-rendered. The whole page — intro copy, every upcoming night, and every
// internal link — is in the HTML on first paint, so Google sees a real page
// without executing any JavaScript. This is the fix for the /events
// "Soft 404" in Search Console.
//
// Two sources of nights:
//
//  1. RECURRING nights come from src/lib/recurringEvents.ts, not the database.
//     A database row holds one fixed date, so the weekly Quiz Session went
//     stale the moment its date passed and the page had nothing to book. The
//     recurrence rolls forward on its own — no weekly admin, ever.
//
//  2. Published events come from the independent events database. Each date
//     links to its registration page on this same domain.

import Link from 'next/link';
import Contact from '@/components/Contact';
import { getPublishedEvents, registrationIsOpen } from '@/lib/publishedEvents';
import { serializeJsonLd } from '@/lib/structuredData';
import { buildEventListing, QUIZ_COVER_PATH } from '@/lib/eventListing';
import { withEventAnnouncements } from '@/lib/eventAnnouncements';
import { AnimatedSection } from '@/components/AnimatedSection';


// An admin can publish at any time; the public list must reflect it immediately.
export const dynamic = 'force-dynamic';


const SITE = 'https://www.grandmajazz.com';

/* Inline icons — kept inline so this page stays a pure server component. */
const ICON = 'inline-block align-[-2px] text-[#B49B73]';

const CalendarIcon = () => (
  <svg className={ICON} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 2v4M16 2v4M3 10h18" /><rect x="3" y="4" width="18" height="18" rx="2" />
  </svg>
);

const ClockIcon = () => (
  <svg className={ICON} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
  </svg>
);

const PinIcon = () => (
  <svg className={ICON} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
  </svg>
);

const breadcrumbJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
    { '@type': 'ListItem', position: 2, name: 'Events', item: `${SITE}/events/` },
  ],
});

/* ------------------------------- card ---------------------------------- */

function NightCard({
  title,
  when,
  time,
  location,
  description,
  price,
  badge,
  heroImagePath,
  heroImageAlt,
  href,
}: {
  title: string;
  when?: string;
  time?: string;
  location: string;
  description?: string;
  price: number;
  badge?: string;
  heroImagePath?: string;
  heroImageAlt?: string;
  href?: string;
}) {
  return (
    <div className="bg-[#181818]/80 backdrop-blur-sm border border-[#B49B73]/20 rounded-box p-6 sm:p-8 hover:border-[#B49B73]/50 transition-colors duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {heroImagePath && <img src={heroImagePath} alt={heroImageAlt || title} className={(heroImagePath === QUIZ_COVER_PATH || heroImagePath === '/images/events/analog-cover.jpg') ? 'w-full max-w-[240px] mx-auto sm:mx-0 sm:w-44 aspect-[4/5] object-contain rounded-lg border border-[#B49B73]/20 shrink-0' : 'w-full sm:w-44 aspect-video object-cover rounded-lg border border-[#B49B73]/20 shrink-0'} loading="lazy" />}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <h3 className="text-2xl font-editorial-ultralight text-[#e3dcd4]">{title}</h3>
            {badge && (
              <span className="font-label-mono text-[10px] uppercase tracking-[0.2em] text-[#B49B73] border border-[#B49B73]/40 rounded-full px-2.5 py-1">
                {badge}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#e3dcd4]/70 font-roboto-light">
            {when && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon /> {when}
              </span>
            )}
            {time && (
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon /> {time}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <PinIcon /> {location}
            </span>
          </div>
          {description && (
            <p className="text-[#e3dcd4]/60 font-roboto-light text-sm mt-3 whitespace-pre-line">
              {description}
            </p>
          )}
        </div>
        <div className="flex flex-col items-start sm:items-end gap-3 shrink-0">
          <span className="text-[#B49B73] font-roboto-light">
            {price > 0 ? `฿${price.toLocaleString('en-GB')}` : 'Free'}
          </span>
          {href ? <Link
            href={href}
            className="gj-cta"
          >
            {href.startsWith('/events/quiz-session-') && when
              ? <>View quiz<span className="sr-only"> for {when}</span></>
              : 'View event'}
          </Link> : <span className="text-[#e3dcd4]/50 text-xs uppercase tracking-widest">Booking details coming soon</span>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- page ---------------------------------- */

export default async function EventsPage() {
  const now = new Date();
  const published = await getPublishedEvents();
  const nextQuiz = published
    .filter(event => /^quiz-session-\d{4}-\d{2}-\d{2}$/.test(event.slug)
      && event.status !== 'cancelled' && new Date(event.startsAt) > now && registrationIsOpen(event))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];

  const { upcoming, past } = buildEventListing(withEventAnnouncements(published), [], now);
  // Keep structured data in the same order as the visible upcoming list.
  const entries = upcoming.map(event => ({ name: event.title, url: `${SITE}${event.href}` }));
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: 'Upcoming sessions at Grandma Jazz',
    itemListElement: entries.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, ...entry })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />

      <div className="min-h-screen pt-28 pb-16 bg-[#181818] relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full bg-[#B49B73]/10 blur-3xl" />

        <div className="container mx-auto px-4 relative">
          <AnimatedSection animation="fadeIn">
            <div className="max-w-2xl mx-auto text-center mb-12">
              <p className="uppercase tracking-[0.25em] text-[#B49B73] text-xs sm:text-sm font-roboto-light mb-4">
                Grandma Jazz · Kamala, Phuket
              </p>
              <h1 className="gj-display-title mb-4">
                Free Saturday <span className="gj-title-accent">quiz</span> in Kamala
              </h1>
              <p className="gj-section-copy">
                Know the song but can’t name the artist? Someone at your table might.
                Come solo and we’ll help you find a team, or bring your friends.
              </p>
              <p className="gj-section-copy mt-4">
                We play in English at <strong className="gj-copy-highlight">4:20 pm Phuket time</strong> on
                the Saturdays listed below. Expect music, films, geography, nature and general knowledge.
              </p>
              {nextQuiz && (
                <Link href={`/events/${nextQuiz.slug}/`} className="gj-cta mt-6">
                  Next quiz · {new Date(nextQuiz.startsAt).toLocaleDateString('en-GB', {
                    day: 'numeric', month: 'long', timeZone: 'Asia/Bangkok',
                  })} <span aria-hidden="true">→</span>
                </Link>
              )}
              <p className="gj-section-copy mt-4">
                Seats are limited. Each guest books separately with their own email and Family name.
                You can join the <Link href="/family/" className="text-[#B49B73] underline underline-offset-4">Family</Link> for free when you book.
              </p>
            </div>
          </AnimatedSection>

          <div className="max-w-4xl mx-auto">
            <AnimatedSection animation="fadeIn">
              <h2 className="font-label-mono text-[10px] uppercase tracking-[0.32em] text-[#e3dcd4]/45 mb-6">
                Upcoming dates
              </h2>
              <div className="grid gap-5 sm:gap-6">
                {upcoming.map((event) => <NightCard key={event.href} {...event} />)}
              </div>
              <div className="gj-section-copy max-w-3xl mx-auto my-10">
                <h2 className="gj-section-title">First time up the hill?</h2>
                <p className="mt-3">
                  We’re a small, independent, plastic-free café in the hills above Kamala Beach.
                  Come early for a coffee made with Chiang Mai beans roasted in Phuket.
                  If you’re travelling from Patong or Bang Tao, use our{' '}
                  <Link href="/visit/" className="text-[#B49B73] underline underline-offset-4">map pin and entrance photo</Link>{' '}
                  for the last turn.
                </p>
                <p className="mt-3">
                  Read <Link href="/blogs/whats-on-at-grandma-jazz-live-sessions-and-saturday-quiz/" className="text-[#B49B73] underline underline-offset-4">what the Saturday quiz is like</Link>{' '}
                  or plan the rest of your day with our{' '}
                  <Link href="/blogs/a-locals-guide-to-kamala-what-to-do-around-grandma-jazz/" className="text-[#B49B73] underline underline-offset-4">local guide to Kamala</Link>.
                </p>
                <p className="mt-3">
                  For live music and DJ sessions, check the dates above. You can also explore our{' '}
                  <Link href="/blogs/" className="text-[#B49B73] underline underline-offset-4">journal</Link> or{' '}
                  <Link href="/products/" className="text-[#B49B73] underline underline-offset-4">shop</Link>.
                </p>
              </div>
              {past.length > 0 && <section aria-labelledby="past-events" className="mt-12">
                <h2 id="past-events" className="font-label-mono text-xs uppercase tracking-[0.24em] text-[#e3dcd4]/65 mb-6">Past events</h2>
                <div className="grid gap-5 sm:gap-6">
                  {past.map(event => <NightCard key={event.href} {...event} />)}
                </div>
              </section>}
              <p className="text-[#e3dcd4]/40 font-roboto-light text-sm mt-6">
                Private bookings and one-off nights — message us on WhatsApp or Instagram, the
                details are just below.
              </p>
            </AnimatedSection>
          </div>
        </div>
      </div>
      <Contact />
    </>
  );
}
