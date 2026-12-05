'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { organizerAttendeesPath, validHostEventId } from '@/lib/hostListRoute.cjs';

export default function HostListEntry() {
  const { isAuthenticated, isAuthLoading, isAdmin } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const eventId = validHostEventId(params?.get('event'));
  const organizerPath = organizerAttendeesPath(eventId);
  const organizerUrl = organizerPath ? organizerPath + '/?organizer=1' : '/events/manage/login/';
  const adminUrl = eventId ? '/admin/events/?attendees=' + eventId : '/admin/events/';
  const entryUrl = eventId ? '/events/host-list/?event=' + eventId : '/events/host-list/';
  const loginUrl = '/login/?redirect=' + encodeURIComponent(entryUrl);

  useEffect(() => {
    if (!eventId || isAuthLoading) return;
    if (isAuthenticated && isAdmin) {
      router.replace(adminUrl);
      return;
    }
    // Keep one-tap access for organizers who already have an Events session.
    // Only use the status; the private attendee list remains behind the existing role checks.
    const controller = new AbortController();
    fetch('/events/api/v1/auth/me', { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(response => {
        if (!controller.signal.aborted && response.ok) window.location.replace(organizerUrl);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [adminUrl, eventId, isAdmin, isAuthenticated, isAuthLoading, organizerUrl, router]);

  return <section className="mx-auto min-h-[66vh] max-w-xl px-6 pb-16 pt-32 text-center">
    <h1 className="gj-display-title">Open the <span className="gj-title-accent">host list</span></h1>
    {!eventId ? <p className="gj-section-copy mt-4">This link doesn’t identify an event. Open Events to find the attendee list.</p>
      : isAuthLoading ? <p className="gj-section-copy mt-4" role="status">Checking your sign-in…</p>
      : <p className="gj-section-copy mt-4">For event hosts and staff only. Use the sign-in you normally use.</p>}
    {!isAuthLoading && <div className="mt-8 flex flex-col items-center gap-3">
      {(!isAuthenticated || isAdmin) && <Link href={isAdmin ? adminUrl : loginUrl} className="gj-cta">
        {isAdmin ? 'Open in Admin Portal' : 'Use my website sign-in'}
      </Link>}
      {isAuthenticated && !isAdmin && <p className="text-sm text-white/75">Your website account doesn’t have admin access.</p>}
      <a href={organizerUrl} className={isAuthenticated && !isAdmin ? 'gj-cta' : 'gj-cta gj-cta--quiet'}>Organizer sign-in</a>
    </div>}
  </section>;
}
