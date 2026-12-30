import type { Metadata } from 'next';
import BambooPlay from './BambooPlay';

export const metadata: Metadata = {
  title: 'Bamboo in your hands | private interaction study',
  robots: { index: false, follow: false },
};
export default function Page() { return <BambooPlay/>; }
