import type { BeholdPost } from "./beholdInstagram";

export const INSTAGRAM_ACCOUNT = "grandmajazzphuket";
const SHORTCODE = /^[A-Za-z0-9_-]{5,64}$/;
const LIMIT = 6;

interface ArchivePost { url: string; pinned?: boolean }
export interface InstagramArchive {
  username: string;
  capturedAt: string;
  posts: ArchivePost[];
}

function instagramShortcode(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname) || url.username || url.password || url.port) return;
    const match = url.pathname.match(/^\/(?:[A-Za-z0-9_.]+\/)?(?:p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/);
    if (match && SHORTCODE.test(match[1])) return match[1];
  } catch { /* A malformed URL is not a new gallery tile. */ }
}

function beholdImage(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    if (url.origin === "https://behold.pictures" && !url.username && !url.password &&
        /^\/[a-f0-9]{64}\/[A-Za-z0-9_=/-]+\.(?:jpg|jpeg|png|webp)$/i.test(url.pathname)) return url.href;
  } catch { /* Ignore malformed upstream thumbnails. */ }
}

export function recentInstagramPosts(data: { username?: string; posts?: BeholdPost[] } | null) {
  if (data?.username !== INSTAGRAM_ACCOUNT || !Array.isArray(data.posts)) return [];
  const seen = new Set<string>();
  return data.posts.flatMap(post => {
    if (!post || post.visibility !== "visible") return [];
    const shortcode = instagramShortcode(post.permalink);
    const cover = [post.sizes?.medium?.mediaUrl, post.sizes?.small?.mediaUrl].map(beholdImage).find(Boolean);
    const timestamp = Date.parse(post.timestamp ?? "");
    if (!shortcode || !cover || !Number.isFinite(timestamp)) return [];
    const caption = post.caption ?? post.prunedCaption;
    const url = new URL(post.permalink!);
    url.search = "";
    url.hash = "";
    return [{ shortcode, cover, timestamp, url: url.href,
      caption: typeof caption === "string" ? caption.trim().slice(0, 10_000) : "",
      kind: post.mediaType === "VIDEO" ? "reel" : "photo",
    }];
  }).sort((a, b) => b.timestamp - a.timestamp).filter(post => {
    if (seen.has(post.shortcode)) return false;
    seen.add(post.shortcode);
    return true;
  }).slice(0, LIMIT);
}

export function addRecentInstagramPosts(archive: InstagramArchive, recent: ReturnType<typeof recentInstagramPosts>) {
  const captured = Date.parse(archive.capturedAt);
  if (archive.username !== INSTAGRAM_ACCOUNT || !Number.isFinite(captured)) return archive;
  const archived = new Set(archive.posts.map(post => instagramShortcode(post?.url)));
  const extras = recent.filter(post => post.timestamp > captured && !archived.has(post.shortcode))
    .map(({ shortcode, url, caption, kind }) => ({ url, caption, kind, image: `recent/${shortcode}.jpg`, pinned: false }));
  if (!extras.length) return archive;
  const firstUnpinned = archive.posts.findIndex(post => !post?.pinned);
  const insert = firstUnpinned < 0 ? archive.posts.length : firstUnpinned;
  return { ...archive, posts: [...archive.posts.slice(0, insert), ...extras, ...archive.posts.slice(insert)] };
}
