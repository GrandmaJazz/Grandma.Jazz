import { siteLanguages } from './siteLocale';

export const visitLanguages = [...siteLanguages, ['ar', 'العربية']] as const;
export type VisitLanguage = (typeof visitLanguages)[number][0];
export type LocalizedVisitLanguage = Exclude<VisitLanguage, 'en'>;

export const visitPath = (language: VisitLanguage) =>
  language === 'en' ? '/visit/' : `/visit/${language.toLowerCase()}/`;

export const visitLanguageFromPath = (pathname: string) =>
  visitLanguages.find(([language]) => visitPath(language) === pathname.replace(/\/?$/, '/'))?.[0];
