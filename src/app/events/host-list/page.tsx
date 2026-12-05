import type { Metadata } from 'next';
import { Suspense } from 'react';
import HostListEntry from './HostListEntry';

export const metadata: Metadata = {
  title: 'Open live host list | Grandma Jazz',
  robots: { index: false, follow: false },
};

export default function HostListPage() {
  return <Suspense fallback={<p className="pt-32 text-center">Opening the host list…</p>}>
    <HostListEntry />
  </Suspense>;
}
