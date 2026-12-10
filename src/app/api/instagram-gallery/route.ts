import { getBeholdInstagram } from '@/lib/beholdInstagram';
import { addRecentInstagramPosts, INSTAGRAM_ACCOUNT, recentInstagramPosts, type InstagramArchive } from '@/lib/instagramGallery';

const expectedPath = '/instagram/instagram-gallery/gallery.json';
const galleryOrigin = process.env.EVENTS_PLATFORM_ORIGIN || 'https://185-111-159-228.sslip.io';

export async function GET() {
  const [archive, fresh] = await Promise.allSettled([
    (async () => {
      const res = await fetch(new URL(expectedPath, galleryOrigin), {
        redirect: 'error', next: { revalidate: 300 }, signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) throw new Error('Archive unavailable');
      return await res.json() as InstagramArchive;
    })(),
    getBeholdInstagram(),
  ]);
  if (archive.status === 'rejected' || archive.value?.username !== INSTAGRAM_ACCOUNT || !Array.isArray(archive.value.posts)) {
    return Response.json({ error: 'Gallery unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  const recent = fresh.status === 'fulfilled' ? recentInstagramPosts(fresh.value) : [];
  const gallery = addRecentInstagramPosts(archive.value, recent);
  return Response.json(gallery, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=120, stale-while-revalidate=120' } });
}
