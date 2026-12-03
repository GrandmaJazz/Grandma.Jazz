import { analogAnnouncement as event } from './eventAnnouncements';

export const analogEventUrl = 'https://www.grandmajazz.com/events/analog-by-beycan-001/';
export const analogMapUrl = 'https://www.google.com/maps/search/?api=1&query=7.943122400000001%2C98.2781763&query_place_id=ChIJ3TSF6sk7UDARzQs68sOWa7s';
export const analogInstagramUrl = 'https://instagram.com/beycanmusic';
type ShareApi = {
  share?: (data: { title: string; text: string; url: string }) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

/** Cancellation never copies or sends anything through a different channel. */
export async function shareAnalogEvent(api: ShareApi): Promise<'shared' | 'copied' | 'cancelled' | 'unavailable'> {
  if (api.share) {
    try {
      await api.share({ title: event.title, text: 'Vinyl listening at Grandma Jazz. Coming soon.', url: analogEventUrl });
      return 'shared';
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    if (!api.clipboard) return 'unavailable';
    await api.clipboard.writeText(analogEventUrl);
    return 'copied';
  } catch {
    return 'unavailable';
  }
}
