import { VisitTranslation, visitCopy } from './VisitTranslation';
import { VisitDrinks } from './VisitDrinks';
import { visitLanguages, visitPath, type VisitLanguage } from '../../../shared/site/visitLocale';
import { SiteNavigationLink } from '@/components/SiteNavigationLink';
import { AccentText } from '@/components/AccentText';
import Image from '@/components/ResponsiveImage';
import Link from 'next/link';
import { BUSINESS_HOURS, GOOGLE_MAPS_URL } from '@/lib/businessDetails';

export function VisitPageContent({ language }: { language: VisitLanguage }) {
  return (
    <article id="gj-public-visit" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#0A0A0A] px-5 pb-20 pt-28 text-[#e3dcd4] sm:px-8 sm:pt-36">
      <noscript><style>{'body:has(#gj-public-visit) > noscript, body:has(#gj-public-visit) > #gj-boot { display: none }'}</style></noscript>
      <div className="mx-auto max-w-5xl">
        <p className="mb-4 font-label-mono text-sm uppercase tracking-[0.2em] text-[#B49B73]">{visitCopy('area', language)}</p>
        <nav aria-label={visitCopy('languages', language)} className="mb-5">
          <ul className="flex flex-wrap gap-2">
            {visitLanguages.map(([code, label]) => (
              <li key={code}>
                <Link href={visitPath(code)} hrefLang={code} lang={code} dir={code === 'ar' ? 'rtl' : 'ltr'}
                  aria-current={code === language ? 'page' : undefined}
                  className={`inline-flex min-h-9 items-center rounded-lg border px-3 py-1 text-sm leading-snug transition-colors hover:border-[#F5F1E6]/70 ${code === language ? 'border-[#B49B73] text-[#E5CB9B]' : 'border-[#B49B73]/35 text-[#F5F1E6]/80'}`}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <h1 className="gj-display-title"><VisitTranslation language={language} text="title">Come and <span className="gj-title-accent">find</span> us.</VisitTranslation></h1>
        <p className="gj-section-copy mt-4 max-w-2xl">
          <VisitTranslation language={language} text="intro">You won’t see us from Kamala Beach. We’re up the hill, with a piano inside and mountain views from the terrace.
          <strong className="gj-copy-highlight"> Come just for coffee.</strong> We use Chiang Mai beans roasted here in Phuket.</VisitTranslation>
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <div className="order-last lg:order-first overflow-hidden rounded-box border border-[#B49B73]/60">
            <Image
              src="/images/exterior.webp"
              alt={visitCopy('alt', language)}
              width={1200}
              height={800}
              className="h-auto w-full"
              sizes="(min-width: 1024px) 550px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
              priority
            />
            <p className="px-5 py-4 text-sm text-[#F5F1E6]/70"><VisitTranslation language={language} text="landmark" /></p>
          </div>

          <div className="rounded-box border border-[#B49B73]/60 p-6 sm:p-8">
            <h2 className="gj-section-title"><VisitTranslation language={language} text="details"><AccentText text="The details" /></VisitTranslation></h2>
            <address lang="en" dir="ltr" className={`mt-5 not-italic leading-relaxed text-[#F5F1E6]/80 ${language === 'ar' ? 'text-right' : ''}`}>
              Grandma Jazz<br />13/20 Moo 6<br />Kamala, Kathu, Phuket 83150<br />Thailand
            </address>
            <p className="mt-6 text-[#F5F1E6]/80"><VisitTranslation language={language} text="hours">{BUSINESS_HOURS.display}</VisitTranslation></p>
            <p className="mt-2 text-sm text-[#F5F1E6]/60"><VisitTranslation language={language} text="holidays" /></p>
            <SiteNavigationLink
              data-gj-directions="visit"
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="gj-cta mt-8"
            >
              <VisitTranslation language={language} text="maps" /> <span aria-hidden="true">{language === 'ar' ? '←' : '→'}</span>
            </SiteNavigationLink>
            <p className="mt-6 text-sm leading-relaxed text-[#F5F1E6]/70">
              <VisitTranslation language={language} text="taxi" />
            </p>
          </div>
        </div>

        <VisitDrinks language={language} />

        <section className="mt-12 max-w-2xl" aria-labelledby="visit-cafe-shop">
          <h2 id="visit-cafe-shop" className="gj-section-title"><VisitTranslation language={language} text="cafeQ"><AccentText text="A weed shop and a café?" /></VisitTranslation></h2>
          <p className="gj-section-copy mt-3">
            <VisitTranslation language={language} text="cafeA" />
          </p>
        </section>


        <section className="mt-16" aria-labelledby="visit-questions">
          <p className="mb-3 font-label-mono text-xs uppercase tracking-[0.2em] text-[#B49B73]"><VisitTranslation language={language} text="before" /></p>
          <h2 id="visit-questions" className="gj-display-title"><VisitTranslation language={language} text="faq">A few things to <span className="gj-title-accent">know</span>.</VisitTranslation></h2>
          <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            <div>
              <h3 className="gj-section-title"><VisitTranslation language={language} text="coffeeQ"><AccentText text="Can I come just for coffee?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="coffeeA">Absolutely. You do not need to buy cannabis to visit Grandma Jazz. Come for coffee, loose-leaf tea, a spot to take photographs, music and <strong className="gj-copy-highlight">a slower afternoon</strong> in the Kamala hills. Our coffee uses Chiang Mai beans roasted in Phuket.</VisitTranslation></p>
              {language === 'en' && (
                <p className="gj-section-copy mt-3">
                  Looking for hidden gems beyond Kamala Beach? Our{' '}
                  <Link href="/blogs/a-locals-guide-to-kamala-what-to-do-around-grandma-jazz/" className="text-[#B49B73] underline underline-offset-4">local guide to Kamala</Link>{' '}
                  takes you from the beach to the hills, with stops for food along the way.
                </p>
              )}
            </div>
            <div id="terrace" className="scroll-mt-28">
              <h3 className="gj-section-title"><VisitTranslation language={language} text="viewQ" /></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="viewA" /></p>
            </div>
            <div id="community" className="scroll-mt-28">
              <h3 className="gj-section-title"><VisitTranslation language={language} text="soloQ" /></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="soloA" /></p>
            </div>
            <div id="saturday-quiz" className="scroll-mt-28">
              <h3 className="gj-section-title"><VisitTranslation language={language} text="quizQ"><AccentText text="When is the Saturday quiz?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="quizA">The <strong className="gj-copy-highlight">free quiz</strong> starts at 4:20 pm Phuket time on scheduled Saturdays. Come with friends or meet your team here. Check the Events page for dates and seats.</VisitTranslation></p>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="quizTickets"><strong className="gj-copy-highlight">Each person books their own free ticket</strong> using the email they joined the Family with. New here? You can join the Family on the booking page.</VisitTranslation></p>
              <Link href="/events/" className="gj-cta mt-4"><VisitTranslation language={language} text="events" /> <span aria-hidden="true">{language === 'ar' ? '←' : '→'}</span></Link>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation language={language} text="musicQ"><AccentText text="Is there live music every week?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="musicA">Live music sessions are <strong className="gj-copy-highlight">occasional</strong>. Check our Events page and Instagram for announced performances.</VisitTranslation></p>
            </div>
            <div id="wifi" className="scroll-mt-28">
              <h3 className="gj-section-title"><VisitTranslation language={language} text="workQ" /></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="workA" /></p>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation language={language} text="plasticQ"><AccentText text="What does plastic-free mean here?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="plasticA">Grandma Jazz has operated as a plastic-free dispensary since opening on 15 January 2023. <strong className="gj-copy-highlight">Refillable tins, bamboo holders and glass bottles</strong> are part of how we put that idea into practice.</VisitTranslation></p>
              <Link href="/products/" className="gj-cta mt-4"><VisitTranslation language={language} text="shop" /> <span aria-hidden="true">{language === 'ar' ? '←' : '→'}</span></Link>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation language={language} text="rulesQ"><AccentText text="What are the house rules?" /></VisitTranslation></h3>
              <p className="gj-reading-copy mt-3"><VisitTranslation language={language} text="rulesA" /></p>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation language={language} text="checkQ"><AccentText text="How do I check before visiting?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation language={language} text="checkA">Our usual hours are {BUSINESS_HOURS.display}. Check Google Maps for holiday changes, or message us with questions about your visit or the quiz.</VisitTranslation></p>
              <a href="https://wa.me/66948605652" target="_blank" rel="noopener noreferrer" className="gj-cta mt-4"><VisitTranslation language={language} text="ask" /> <span aria-hidden="true">{language === 'ar' ? '←' : '→'}</span></a>
            </div>
          </div>
        </section>

        <p className="mt-12 text-base leading-relaxed text-[#F5F1E6]/75">
          {visitCopy('closing', language)}{' '}
          <Link href="/events/" className="text-[#B49B73] underline underline-offset-4">{visitCopy('closingEvents', language)}</Link>
          {language === 'en' ? ', or ' : ' · '}
          <Link href="/blogs/visiting-grandma-jazz-a-guide-to-finding-us/" className="text-[#B49B73] underline underline-offset-4">{visitCopy('closingGuide', language)}</Link>{language === 'en' ? '.' : ''}
        </p>
      </div>
    </article>
  );
}
