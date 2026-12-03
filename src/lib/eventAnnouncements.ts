import type { PublicEvent } from './publishedEvents';

// Announcement only. Keep the corresponding booking record in draft until
// Family enforcement and paid reservation acceptance are released and verified.
export const analogAnnouncement = {
  slug: 'analog-by-beycan-001',
  title: 'ANALOG by BEYCAN — 001',
  subtitle: 'Coming soon — vinyl listening, a curated record corner and 20 places. ฿420 including a welcome drink.',
  venueName: 'Grandma Jazz, Kamala, Phuket',
  heroImagePath: '/images/events/analog-cover.jpg',
  heroImageAlt: 'ANALOG by BEYCAN — ivory and gold vinyl listening illustration',
  registration: { state: 'closed' },
  ticketPriceMinor: 42000,
  announcement: true,
} satisfies Omit<PublicEvent, 'startsAt' | 'endsAt' | 'timezone'> & { ticketPriceMinor: number; announcement: true };

export type EventListingEntry = (PublicEvent & { inviteOnly?: boolean; ticketPriceMinor?: number | null; announcement?: false }) | typeof analogAnnouncement;

/** One listing per session, including when the bookable event is later released. */
export function withEventAnnouncements(published: PublicEvent[]): EventListingEntry[] {
  return published.some(event => event.slug === analogAnnouncement.slug)
    ? published
    : [...published, analogAnnouncement];
}

/** Standalone announcements use the website chrome, rather than platform chrome. */
export function isEventAnnouncementPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === `/events/${analogAnnouncement.slug}`;
}
