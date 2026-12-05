import NativeSettingsPanel from '@/components/admin/NativeSettingsPanel';
import { validHostEventId } from '@/lib/hostListRoute.cjs';
import '@/components/admin/native-settings.css';

export default async function AdminSection({ searchParams }: {
  searchParams: Promise<{ attendees?: string | string[] }>;
}) {
  const { attendees } = await searchParams;
  return <NativeSettingsPanel section="events" attendeeEventId={validHostEventId(attendees) || undefined} />;
}
