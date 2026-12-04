export const siteLanguages = [
  ['en', 'English'],
  ['th', 'ไทย'],
  ['ru', 'Русский'],
] as const;
export type SiteLanguage = typeof siteLanguages[number][0];

export function isSiteLanguage(input: unknown): input is SiteLanguage {
  return siteLanguages.some(([code]) => code === input);
}

// Suggest the preferred supported language without guessing from IP or redirecting.
export function suggestLanguage(preferences: readonly string[]): SiteLanguage | null {
  for (const tag of preferences) {
    const base = tag.trim().toLowerCase().split('-')[0];
    if (isSiteLanguage(base)) return base === 'en' ? null : base;
  }
  return null;
}

const navigation = {
  en: { shop:'Shop All', events:'EVENTS', family:'Family', journal:'Blogs', language:'Website language', visit:'Visit us', directions:'Get directions' },
  th: { shop:'ร้านค้า', events:'กิจกรรม', family:'ครอบครัว', journal:'บล็อก', language:'ภาษาของเว็บไซต์', visit:'มาเยี่ยมเรา', directions:'ดูเส้นทาง' },
  ru: { shop:'Магазин', events:'События', family:'Семья', journal:'Блог', language:'Язык сайта', visit:'Как нас найти', directions:'Проложить маршрут' },
};
export const navigationLabels = (language: SiteLanguage) => navigation[language];
