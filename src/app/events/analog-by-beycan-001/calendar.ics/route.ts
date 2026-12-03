// Retire the previous save-the-date without affecting the announcement URL.
export function GET() {
  return new Response('The event date has not been announced.', {
    status: 410,
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });
}
