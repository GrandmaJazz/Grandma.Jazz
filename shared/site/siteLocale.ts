export const siteLanguages = [
  ['en', 'English'],
  ['th', 'ไทย'],
  ['ru', 'Русский'],
  ['zh-Hans', '简体中文'],
  ['es', 'Español'],
] as const;
export type SiteLanguage = typeof siteLanguages[number][0];

export function isSiteLanguage(input: unknown): input is SiteLanguage {
  return siteLanguages.some(([code]) => code === input);
}

// Suggest the preferred supported language without guessing from IP or redirecting.
export function suggestLanguage(preferences: readonly string[]): SiteLanguage | null {
  for (const tag of preferences) {
    const normalized = tag.trim().toLowerCase().split('-');
    const base = normalized[0];
    // Do not suggest Simplified Chinese to visitors who prefer Traditional Chinese.
    if (base === 'zh' && !normalized.some(part => ['hant', 'tw', 'hk', 'mo'].includes(part))) {
      return 'zh-Hans';
    }
    if (isSiteLanguage(base)) return base === 'en' ? null : base;
  }
  return null;
}

const navigation = {
  en: { shop:'Shop All', events:'EVENTS', family:'Family', journal:'Blogs', language:'Website language', visit:'Visit us', directions:'Get directions', more:'More languages…', suggested:'Suggested' },
  th: { shop:'ร้านค้า', events:'กิจกรรม', family:'ครอบครัว', journal:'บล็อก', language:'ภาษาของเว็บไซต์', visit:'มาเยี่ยมเรา', directions:'ดูเส้นทาง', more:'ภาษาอื่น ๆ…', suggested:'แนะนำ' },
  ru: { shop:'Магазин', events:'События', family:'Семья', journal:'Блог', language:'Язык сайта', visit:'Как нас найти', directions:'Проложить маршрут', more:'Другие языки…', suggested:'Рекомендуется' },
  'zh-Hans': { shop:'商店', events:'活动', family:'家族', journal:'博客', language:'网站语言', visit:'来店指南', directions:'查看路线', more:'更多语言…', suggested:'推荐' },
  es: { shop:'Tienda', events:'Eventos', family:'Familia', journal:'Blog', language:'Idioma del sitio web', visit:'Visítanos', directions:'Cómo llegar', more:'Más idiomas…', suggested:'Sugerido' },
};
export const navigationLabels = (language: SiteLanguage) => navigation[language];

/** Do not offer browser translation on account or personal transaction pages. */
export function allowPublicLanguageTools(pathname: string): boolean {
  return !/^\/(admin|private|account|profile|checkout|orders|login|register)(\/|$)/i.test(pathname);
}
