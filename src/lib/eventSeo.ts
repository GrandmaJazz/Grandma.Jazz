import type { PublicEventDetail } from './publishedEvents';
import { SITE_URL } from './structuredData';

export const QUIZ_SHARE_IMAGE = {
  url: '/images/events/saturday-quiz-share.jpg',
  width: 1280, height: 720,
  alt: 'Grandma Jazz café entrance in the hills above Kamala, Phuket',
};

export function eventShareImage(event: PublicEventDetail, discovery: ReturnType<typeof quizDiscovery>) {
  if (discovery && !discovery.past && !event.heroImagePath) return QUIZ_SHARE_IMAGE;
  return { url: event.heroImagePath || '/images/og-image.jpg', ...(event.heroImagePath && event.heroImageAlt ? { alt: event.heroImageAlt } : {}) };
}

export function publishedEventSchema(event: PublicEventDetail) {
  const url = `${SITE_URL}/events/${encodeURIComponent(event.slug)}/`;
  const cancelled = event.status === 'cancelled' || event.registration.state === 'cancelled';
  const atGrandmaJazz = event.venue?.name.trim().toLowerCase() === 'grandma jazz';
  const useCafeAddress = atGrandmaJazz && /^quiz-session-\d{4}-\d{2}-\d{2}$/.test(event.slug);
  return {
    '@context': 'https://schema.org', '@type': 'Event', '@id': `${url}#event`,
    name: event.title, description: event.subtitle || undefined, url,
    startDate: event.startsAt, endDate: event.endsAt,
    eventStatus: cancelled ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    image: [event.heroImagePath ? new URL(event.heroImagePath, SITE_URL).href : `${SITE_URL}/images/og-image.jpg`],
    organizer: { '@type': 'Organization', '@id': `${SITE_URL}/#business`, name: 'Grandma Jazz', url: `${SITE_URL}/` },
    ...(event.venue ? { location: {
      '@type': 'Place', name: event.venue.name,
      address: useCafeAddress
        ? { '@type': 'PostalAddress', streetAddress: '13/20 Moo 6', addressLocality: 'Kamala', addressRegion: 'Phuket', postalCode: '83150', addressCountry: 'TH' }
        : { '@type': 'PostalAddress', streetAddress: [event.venue.addressLine1, event.venue.addressLine2].filter(Boolean).join(', '), addressLocality: event.venue.city, addressCountry: event.venue.country },
    } } : {}),
    // The public API does not expose a ticket price. Do not invent offers.
  };
}

// Limit this policy to the dated public quiz series, not one-off or private events.
export function quizDiscovery(event: PublicEventDetail, now = Date.now()) {
  const start = Date.parse(event.startsAt);
  if (!/^quiz-session-\d{4}-\d{2}-\d{2}$/.test(event.slug) || !Number.isFinite(start)) return null;
  if (event.status === 'cancelled' || event.registration.state === 'cancelled') return null;
  const end = Date.parse(event.endsAt);
  const past = Number.isFinite(end) && end >= start && end <= now;
  const timezone = 'Asia/Bangkok';
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, dateStyle: 'long' }).format(start);
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: 'numeric', minute: '2-digit', hour12: true }).format(start);
  return {
    past,
    title: `${past ? 'Past Quiz' : 'Free Quiz'} in Kamala, Phuket · ${date}`,
    description: past
      ? `The ${date} quiz at Grandma Jazz has ended. See upcoming dates on the Events page.`
      : `Join the free Grandma Jazz quiz on ${date} at ${time} Phuket time in Kamala. Come solo or with friends. Join the Family to reserve a seat.`,
  };
}
