import type { Metadata } from 'next';
import Link from 'next/link';
import { LanguageSelect } from '../../../shared/site/LanguageSelect';

export const metadata: Metadata = {
  title: 'Choose your language',
  description: 'Choose a language for the Grandma Jazz homepage, Visit page and Garments newsstand, or learn how to translate the public Grandma Jazz website in your browser.',
  alternates: { canonical: '/language/' },
};

const browsers = [
  { name: 'Chrome', hint: 'Open the menu and choose Translate. On desktop, you can also right-click the page.', href: 'https://support.google.com/chrome/answer/173424' },
  { name: 'Safari', hint: 'Open the Page Menu near the address bar and choose Translate, if offered.', href: 'https://support.apple.com/guide/safari/translate-a-webpage-ibrw646b2ca2/mac' },
  { name: 'Firefox', hint: 'Use the translation icon near the address bar or look for Translate in the browser menu.', href: 'https://support.mozilla.org/en-US/kb/website-translation' },
];

export default function LanguagePage() {
  return (
    <main className="min-h-screen bg-[#0A0A0A] px-5 pb-20 pt-28 text-[#e3dcd4] sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-2xl">
        <h1 className="gj-display-title">Make yourself <span className="gj-title-accent">at home</span>.</h1>
        <p className="mt-5 leading-relaxed">Choose a language for the homepage, Visit page, Garments newsstand and site navigation.</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <LanguageSelect showMore={false} placement="start" />
          <Link className="gj-cta" href="/visit/">Open the Visit page <span aria-hidden="true">→</span></Link>
        </div>
        <section className="mt-12 border-t border-[#B49B73]/40 pt-8" aria-labelledby="translate-public-pages">
          <h2 id="translate-public-pages" className="gj-section-title">Translate public pages</h2>
          <p className="mt-4 leading-relaxed">For more languages and other public pages, use Translate in your browser. Choose from the languages your browser offers. Already switched the page language here? Set it back to English before using browser translation for the clearest result.</p>
          <ul className="mt-4 space-y-4">
            {browsers.map(browser => (
              <li key={browser.name}>
                <a className="font-semibold text-[#ccb38d] underline underline-offset-4" href={browser.href} rel="noreferrer">{browser.name}</a>
                <p className="mt-1 text-sm leading-relaxed">{browser.hint}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-[#E3DCD4]/80">Automatic translations can make mistakes or skip text in images. Turn browser translation off before entering personal details or paying, and check the amount and currency in the original checkout.</p>
        </section>
      </div>
    </main>
  );
}
