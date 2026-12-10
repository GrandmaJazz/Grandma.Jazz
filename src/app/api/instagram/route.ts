// src/app/api/instagram/route.ts
// Serves the live Instagram feed (via Behold) for the Contact section.
// Fetched server-side and cached so we stay well within Behold's free tier
// no matter how much traffic the site gets.

import { getBeholdInstagram } from '@/lib/beholdInstagram';

export const revalidate = 21600;

export async function GET() {
  try {
    const data = await getBeholdInstagram();
    const rawPosts = Array.isArray(data?.posts) ? data.posts : [];

    const posts = rawPosts.map((p) => ({
      id: p.id ?? p.permalink ?? '',
      permalink: p.permalink ?? '',
      mediaType: p.mediaType ?? 'IMAGE',
      thumb: p.sizes?.small?.mediaUrl ?? p.sizes?.medium?.mediaUrl ?? p.mediaUrl ?? '',
      full: p.sizes?.large?.mediaUrl ?? p.sizes?.full?.mediaUrl ?? p.mediaUrl ?? '',
      caption: (p.prunedCaption ?? p.caption ?? '').trim(),
      color: p.colorPalette?.dominant ?? '10,10,10',
    }));

    return Response.json({
      username: data?.username ?? '',
      profilePictureUrl: data?.profilePictureUrl ?? null,
      posts,
    });
  } catch {
    return Response.json({ username: '', profilePictureUrl: null, posts: [] });
  }
}
