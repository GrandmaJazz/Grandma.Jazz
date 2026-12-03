import { publishedQuiz } from './publishedEvents';
import { formatOccurrenceDate, relativeLabel, type Occurrence } from './recurringEvents';
import { quizPath } from './quizSeo';
import type { EventListingEntry } from './eventAnnouncements';
import type { PublicEvent } from './publishedEvents';

export const QUIZ_COVER_PATH = '/images/events/saturday-quiz-cover.svg';
const QUIZ_COVER_ALT = 'Grandma Jazz quiz illustration: four guests, gold hats, a question mark and a hillside café';

const registrationLabels: Record<string, string> = {
  open: 'Booking open', limited: 'Few places left', full: 'Fully booked',
  closed: 'Booking closed', not_yet_open: 'Booking opens soon', cancelled: 'Cancelled',
};

/** End times decide when an event moves to the archive, in every visitor timezone. */
export function buildEventListing(published: EventListingEntry[], occurrences: Occurrence[], now = new Date()) {
  const cards = published.map(event => {
    const scheduled = event.announcement !== true;
    // Until the events backend migration is released, the existing Ferry Christmas
    // record has no price/invitation fields. Never advertise it as free.
    const ferry = event.slug === 'ferry-christmas';
    const quiz = /^quiz-session-\d{4}-\d{2}-\d{2}$/.test(event.slug);
    const inviteOnly = scheduled ? event.inviteOnly ?? ferry : false;
    const price = typeof event.ticketPriceMinor === 'number' && event.ticketPriceMinor > 0 ? event.ticketPriceMinor / 100 : ferry ? 2000 : 0;
    return ({
      title: event.title,
      start: scheduled ? Date.parse(event.startsAt) : null,
      end: scheduled ? Date.parse(event.endsAt) : null,
      when: scheduled ? new Date(event.startsAt).toLocaleDateString('en-GB', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: event.timezone,
      }) : undefined,
      time: scheduled ? new Date(event.startsAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: event.timezone }) : undefined,
      location: event.venueName || 'Grandma Jazz, Kamala, Phuket',
      description: event.subtitle || undefined,
      price,
      heroImagePath: quiz ? QUIZ_COVER_PATH : event.heroImagePath || undefined,
      heroImageAlt: quiz ? QUIZ_COVER_ALT : event.heroImageAlt || event.title,
      badge: !scheduled ? 'Coming soon' : Date.parse(event.endsAt) <= now.getTime() ? 'Past event' : inviteOnly ? 'Invitation only' : registrationLabels[event.registration.state] || 'View details',
      href: `/events/${encodeURIComponent(event.slug)}/`,
    });
  });
  const scheduledEvents = published.filter((event): event is PublicEvent => event.announcement !== true);
  for (const occurrence of occurrences) {
    if (publishedQuiz(occurrence, scheduledEvents)) continue;
    cards.push({
      title: occurrence.title, start: occurrence.start.getTime(), end: occurrence.end.getTime(),
      when: formatOccurrenceDate(occurrence.start), time: occurrence.isoWithOffset.slice(11, 16),
      location: occurrence.location, description: occurrence.description, price: occurrence.priceTHB,
      heroImagePath: occurrence.seriesId === 'quiz-sessions' ? QUIZ_COVER_PATH : undefined,
      heroImageAlt: occurrence.seriesId === 'quiz-sessions' ? QUIZ_COVER_ALT : occurrence.title,
      badge: relativeLabel(occurrence.start, now) || 'Upcoming', href: quizPath(occurrence),
    });
  }
  return {
    upcoming: cards.filter(event => event.end === null || event.end > now.getTime())
      .sort((a, b) => a.start === null ? Number(b.start !== null) : b.start === null ? -1 : a.start - b.start),
    past: cards.filter(event => event.end !== null && event.end <= now.getTime())
      .sort((a, b) => (b.start ?? 0) - (a.start ?? 0)),
  };
}
