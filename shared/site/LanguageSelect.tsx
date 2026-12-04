'use client';
import { navigationLabels, siteLanguages, isSiteLanguage } from './siteLocale';
import { setSiteLanguage, useSiteLanguage } from './useSiteLanguage';

export function LanguageSelect() {
  const { language, suggestion } = useSiteLanguage();
  const labels = navigationLabels(language);
  return <div className="inline-flex flex-wrap items-center justify-center gap-2">
    <select aria-label={labels.language} lang={language} value={language}
      className="min-h-11 max-w-36 rounded-full border border-[#B49B73]/50 bg-[#181818] px-2 text-xs text-[#F5F1E6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B49B73]"
      onChange={event => { const value = event.currentTarget.value; if (isSiteLanguage(value)) setSiteLanguage(value); }}>
      {siteLanguages.map(([code, native]) => <option key={code} value={code} lang={code}>{native}{suggestion === code ? ' · Suggested' : ''}</option>)}
    </select>
  </div>;
}
