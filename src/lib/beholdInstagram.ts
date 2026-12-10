const FEED_ID = 'ouVgFDZCMDn3pIuVGCoa';
const FEED_URL = `https://feeds.behold.so/${FEED_ID}`;

// Refresh at most every 6 hours (Behold updates once a day on the free plan).
interface BeholdSize {
  mediaUrl?: string;
}

export interface BeholdPost {
  id?: string;
  permalink?: string;
  mediaType?: string;
  visibility?: string;
  timestamp?: string;
  mediaUrl?: string;
  prunedCaption?: string;
  caption?: string;
  sizes?: {
    small?: BeholdSize;
    medium?: BeholdSize;
    large?: BeholdSize;
    full?: BeholdSize;
  };
  colorPalette?: { dominant?: string };
}

interface BeholdFeed {
  username?: string;
  profilePictureUrl?: string;
  posts?: BeholdPost[];
}

export async function getBeholdInstagram(): Promise<BeholdFeed | null> {
  const res = await fetch(FEED_URL, {
    headers: { Referer: 'https://www.grandmajazz.com/' },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(10_000),
  });
  return res.ok ? res.json() : null;
}
