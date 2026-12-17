import { notFound } from 'next/navigation';
import { visitLanguages, type LocalizedVisitLanguage } from '../../../../shared/site/visitLocale';
import { VisitPageContent } from '../VisitPageContent';
import { makeVisitMetadata } from '../visitMetadata';

type Props = { params: Promise<{ language: string }> };
const locales = visitLanguages.map(([code]) => code).filter((code): code is LocalizedVisitLanguage => code !== 'en');
export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map(code => ({ language: code.toLowerCase() }));
}
async function resolveLanguage(params: Props['params']) {
  const { language } = await params;
  const code = locales.find(locale => locale.toLowerCase() === language);
  if (!code) notFound();
  return code;
}
export async function generateMetadata({ params }: Props) {
  return makeVisitMetadata(await resolveLanguage(params));
}
export default async function LocalizedVisitPage({ params }: Props) {
  return <VisitPageContent language={await resolveLanguage(params)} />;
}
