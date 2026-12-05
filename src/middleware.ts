import { NextResponse, type NextRequest } from 'next/server';
import { hostListEntryRedirect } from './lib/hostListRoute.cjs';
import { needsPageSlash } from './lib/canonicalPath.cjs';

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/' && request.nextUrl.searchParams.get('piano') === 'scroll') {
    return NextResponse.redirect(new URL('/piano-preview/', request.url), 307);
  }
  const hostList = hostListEntryRedirect(request.nextUrl.pathname, request.method,
    request.nextUrl.searchParams.get('organizer'), request.headers.get('rsc') === '1');
  if (hostList) return NextResponse.redirect(new URL(hostList, request.url), 307);

  if (needsPageSlash(request.nextUrl.pathname, request.headers.get('rsc') === '1')) {
    // NextURL retains the original trailingSlash flag when pathname changes.
    // A native URL preserves the added slash in the Location header.
    const url = new URL(request.url);
    url.pathname += '/';
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
