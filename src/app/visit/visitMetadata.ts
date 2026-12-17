import type { Metadata } from 'next';
import { visitLanguages, visitPath, type VisitLanguage } from '../../../shared/site/visitLocale';
import { visitCopy } from './VisitTranslation';

const site = 'https://www.grandmajazz.com';
export const visitAlternates = {
  ...Object.fromEntries(visitLanguages.map(([language]) => [language, site + visitPath(language)])),
  'x-default': site + visitPath('en'),
};

export function makeVisitMetadata(language: VisitLanguage): Metadata {
  const title = visitCopy('metaTitle', language);
  const description = visitCopy('metaDescription', language);
  const url = visitPath(language);
  return {
    title,
    description,
    alternates: { canonical: url, languages: visitAlternates },
    openGraph: {
      title: language === 'en' ? 'Visit Grandma Jazz in Kamala, Phuket' : title,
      description: language === 'en' ? 'Opening hours, directions, coffee and free Saturday quiz sessions at our café in the Kamala hills.' : description,
      url,
      images: [{ url: '/images/exterior.webp', alt: visitCopy('alt', language) }],
    },
    ...(language === 'en' ? {} : { twitter: { card: 'summary_large_image', title, description, images: ['/images/exterior.webp'] } }),
  };
}
