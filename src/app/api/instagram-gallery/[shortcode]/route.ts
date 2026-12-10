import { getBeholdInstagram } from '@/lib/beholdInstagram';
import { recentInstagramPosts } from '@/lib/instagramGallery';

export async function GET(_request: Request, { params }: { params: Promise<{ shortcode: string }> }) {
  const { shortcode } = await params;
  if (/^[A-Za-z0-9_-]{5,64}$/.test(shortcode)) {
    const feed = await getBeholdInstagram().catch(() => null);
    const cover = recentInstagramPosts(feed).find(post => post.shortcode === shortcode)?.cover;
    if (cover) return new Response(null, {
      status: 302,
      headers: { Location: cover, 'Cache-Control': 'public, max-age=300', 'Referrer-Policy': 'no-referrer' },
    });
  }
  return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
