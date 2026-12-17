import { VisitPageContent } from './VisitPageContent';
import { makeVisitMetadata } from './visitMetadata';

export const metadata = makeVisitMetadata('en');

export default function VisitPage() {
  return <VisitPageContent language="en" />;
}
