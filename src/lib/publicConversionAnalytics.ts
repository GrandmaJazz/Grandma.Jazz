import { permitsAnalytics } from './privacyChoices';
import { visitLanguageFromPath, visitPath } from '../../shared/site/visitLocale';

type AnalyticsWindow = Window & { gtag?: (...args: unknown[]) => void };
const quizSlug = /^quiz-session-\d{4}-\d{2}-\d{2}$/;
const publicDirectionsPage = /^\/(?:visit|events|blogs|products|garments)?\/?$/;

function emit(
  name: 'directions_click' | 'quiz_booking_confirmed',
  path: string,
  details: { placement: 'visit' | 'footer' } | { event_slug: string },
) {
  try {
    if (typeof window === 'undefined' || !permitsAnalytics()) return;
    (window as AnalyticsWindow).gtag?.('event', name, {
      ...details,
      page_location: new URL(path, window.location.origin).href,
      page_referrer: '',
    });
  } catch {
    // Optional reporting must never interrupt directions or registration.
  }
}

export function trackDirections(path: string, placement: 'visit' | 'footer') {
  const language = visitLanguageFromPath(path);
  if (!language && !publicDirectionsPage.test(path)) return;
  emit('directions_click', language ? visitPath(language) : path, { placement });
}

export function trackQuizBooking(path: string, slug: unknown) {
  if (typeof slug !== 'string' || !quizSlug.test(slug)) return;
  if (path.replace(/\/$/, '') !== `/events/${slug}/register`) return;
  emit('quiz_booking_confirmed', `/events/${slug}/`, { event_slug: slug });
}
