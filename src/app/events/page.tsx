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
import './events-continuity.css';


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

/* The lead event keeps its artwork; repeated dates become a readable calendar. */
type Night = ReturnType<typeof buildEventListing>['upcoming'][number];

function NightCard({ title, when, time, location, description, price, badge, heroImagePath, heroImageAlt, href, start, featured = false }: Night & { featured?: boolean }) {
  const quiz = href.startsWith('/events/quiz-session-');
  const showArtwork = heroImagePath && (featured || !quiz);
  return (
    <article className={featured ? 'gj-event-feature' : quiz ? 'gj-event-row gj-event-row--quiz' : 'gj-event-row'}>
      {showArtwork && <img src={heroImagePath} alt={heroImageAlt || title}
        className={`gj-event-art ${heroImagePath === QUIZ_COVER_PATH || heroImagePath === '/images/events/analog-cover.jpg' ? 'gj-event-poster' : ''}`}
        loading={featured ? 'eager' : 'lazy'} decoding="async" />}
      <div className="gj-event-date">
        {featured && <p className="gj-event-label">{when ? 'Next date' : 'Coming soon'}</p>}
        {when && <time dateTime={start === null ? undefined : new Date(start).toISOString()}><CalendarIcon /> {when}</time>}
        {time && <span><ClockIcon /> {time}</span>}
      </div>
      <div className="gj-event-details">
        {featured ? <h2 className="gj-event-title">{title}</h2> : <h3 className="gj-event-title">{title}</h3>}
        <p className="gj-event-location"><PinIcon /> {location}</p>
        {description && <p className="gj-section-copy gj-event-description">{description}</p>}
        {badge && <span className="gj-event-badge">{badge}</span>}
      </div>
      <div className="gj-event-action">
        <span className="gj-event-price">{price > 0 ? `฿${price.toLocaleString('en-GB')}` : 'Free'}</span>
        {href ? <Link href={href} className={featured ? 'gj-cta' : 'gj-cta gj-cta--quiet'}>
          {quiz && when ? <>View quiz<span className="sr-only"> for {when}</span></> : 'View event'}
          <span aria-hidden="true">→</span>
        </Link> : <span className="gj-event-unavailable">Booking details coming soon</span>}
      </div>
    </article>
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
  const [featured, ...remaining] = upcoming;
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

      <div className="gj-events-page">
        <div className="gj-events-intro">
          <div className="gj-events-wrap gj-events-intro-grid">
            <div className="gj-events-welcome">
              <p className="gj-event-label">Grandma Jazz · Kamala, Phuket</p>
              <h1 className="gj-display-title">
                Free Saturday <span className="gj-title-accent">quiz</span> in Kamala
              </h1>
              <p className="gj-section-copy">
                Know the song but can’t name the artist? Someone at your table might.
                Come solo and we’ll help you find a team, or bring your friends.
              </p>
              {nextQuiz && (
                <Link href={`/events/${nextQuiz.slug}/`} className={featured?.href === `/events/${nextQuiz.slug}/` ? "gj-cta gj-events-mobile-next" : "gj-cta gj-events-next"}>
                  Next quiz · {new Date(nextQuiz.startsAt).toLocaleDateString('en-GB', {
                    day: 'numeric', month: 'long', timeZone: 'Asia/Bangkok',
                  })} <span aria-hidden="true">→</span>
                </Link>
              )}
              <p className="gj-section-copy">
                We play in English at <strong className="gj-copy-highlight">4:20 pm Phuket time</strong> on
                the Saturdays listed below. Expect music, films, geography, nature and general knowledge.
              </p>
              <p className="gj-section-copy">
                Seats are limited. Each guest books separately with their own email and Family name.
                You can join the <Link href="/family/" className="gj-events-inline">Family</Link> for free when you book.
              </p>
            </div>
            {featured && <div className="gj-events-feature-wrap"><NightCard {...featured} featured /></div>}
          </div>
        </div>

        <div className="gj-events-wrap gj-events-listing">
          <section aria-labelledby="upcoming-events">
            <h2 id="upcoming-events" className="gj-section-title">Upcoming <span className="gj-title-accent">dates</span></h2>
            {remaining.length > 0 ? <div className="gj-events-rows">
              {remaining.map(event => <NightCard key={event.href} {...event} />)}
            </div> : <p className="gj-section-copy">{featured ? 'More dates will be listed here when announced.' : 'New dates will be listed here when announced.'}</p>}
          </section>
              <section className="gj-events-info gj-section-copy">
                <h2 className="gj-section-title">First time up the <span className="gj-title-accent">hill?</span></h2>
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
              </section>
              {past.length > 0 && <section aria-labelledby="past-events" className="gj-events-archive">
                <h2 id="past-events" className="gj-section-title">Past <span className="gj-title-accent">events</span></h2>
                <div className="gj-events-rows">
                  {past.map(event => <NightCard key={event.href} {...event} />)}
                </div>
              </section>}
              <p className="gj-section-copy gj-events-private">
                Private bookings and one-off nights — message us on WhatsApp or Instagram, the
                details are just below.
              </p>
        </div>
      </div>
      <Contact />
    </>
  );
}
