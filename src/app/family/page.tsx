'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { FAMILY_EMBED_URL } from '@/lib/externalLinks';
import './family-screen.css';
import { observeFamilyViewport } from './familyViewport';

// Vercel builds the embedded Family UI with the surrounding site.
// The existing member and signup APIs are still routed to the platform.
export default function FamilyPage() {
  const screen = useRef<HTMLElement>(null);
  const [frameUrl, setFrameUrl] = useState(FAMILY_EMBED_URL);
  useLayoutEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("brick-access");
    if (token) window.history.replaceState(window.history.state, "", location.pathname + location.search);
    setFrameUrl(token && /^[A-Za-z0-9_-]{43}$/.test(token)
      ? FAMILY_EMBED_URL + "#brick-access=" + token
      : FAMILY_EMBED_URL);
  }, []);
  useLayoutEffect(() => {
    if (screen.current) return observeFamilyViewport(screen.current);
  }, []);

  return (
    <section ref={screen} aria-label="Join the Grandma Jazz family" className="gj-family-screen">
        <h1 className="sr-only">Join the Grandma Jazz Family</h1>
        <iframe
          key={frameUrl}
          src={frameUrl}
          referrerPolicy="no-referrer"
          title="Grandma Jazz Family Wall"
          className="gj-family-frame"
        />
    </section>
  );
}
