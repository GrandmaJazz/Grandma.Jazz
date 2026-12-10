import { VisitTranslation } from './VisitTranslation';
import { SiteNavigationLink } from '@/components/SiteNavigationLink';
import { AccentText } from '@/components/AccentText';
import type { Metadata } from 'next';
import Image from '@/components/ResponsiveImage';
import Link from 'next/link';
import { BUSINESS_HOURS, GOOGLE_MAPS_URL } from '@/lib/businessDetails';

export const metadata: Metadata = {
  title: 'Visit Our Hillside Café in Kamala, Phuket',
  description:
    'Find Grandma Jazz in the Kamala hills: Phuket-roasted coffee, vintage interiors, mountain views and a free Saturday quiz. Opening hours and directions.',
  alternates: { canonical: '/visit/' },
  openGraph: {
    title: 'Visit Grandma Jazz in Kamala, Phuket',
    description: 'Opening hours, directions, coffee and free Saturday quiz sessions at our café in the Kamala hills.',
    url: '/visit/',
    images: [{ url: '/images/exterior.webp', alt: 'The hillside entrance to Grandma Jazz in Kamala' }],
  },
};

export default function VisitPage() {
  return (
    <article className="min-h-screen bg-[#0A0A0A] px-5 pb-20 pt-28 text-[#e3dcd4] sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-5xl">
        <p className="mb-4 font-label-mono text-sm uppercase tracking-[0.2em] text-[#B49B73]">Kamala, Phuket</p>
        <h1 className="gj-display-title"><VisitTranslation text="title">Come and <span className="gj-title-accent">find</span> us.</VisitTranslation></h1>
        <p className="gj-section-copy mt-4 max-w-2xl">
          <VisitTranslation text="intro">Grandma Jazz is an independent café in the hills above Kamala, away from the beach road. Come for Phuket-roasted coffee,
          vintage interiors, mountain views, music and <strong className="gj-copy-highlight">a little time to slow down</strong>. Use the map pin for the final turn and look for the entrance pictured below.</VisitTranslation>
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <div className="overflow-hidden rounded-box border border-[#B49B73]/60">
            <Image
              src="/images/exterior.webp"
              alt="Grandma Jazz hillside entrance with string lights and the Kamala hills behind it"
              width={1200}
              height={800}
              className="h-auto w-full"
              sizes="(min-width: 1024px) 550px, (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
              priority
            />
            <p className="px-5 py-4 text-sm text-[#F5F1E6]/70"><VisitTranslation text="landmark" /></p>
          </div>

          <div className="rounded-box border border-[#B49B73]/60 p-6 sm:p-8">
            <h2 className="gj-section-title"><VisitTranslation text="details"><AccentText text="The details" /></VisitTranslation></h2>
            <address className="mt-5 not-italic leading-relaxed text-[#F5F1E6]/80">
              Grandma Jazz<br />13/20 Moo 6<br />Kamala, Kathu, Phuket 83150<br />Thailand
            </address>
            <p className="mt-6 text-[#F5F1E6]/80"><VisitTranslation text="hours">{BUSINESS_HOURS.display}</VisitTranslation></p>
            <p className="mt-2 text-sm text-[#F5F1E6]/60"><VisitTranslation text="holidays" /></p>
            <SiteNavigationLink
              directionsPlacement="visit"
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="gj-cta mt-8"
            >
              <VisitTranslation text="maps" /> <span aria-hidden="true">→</span>
            </SiteNavigationLink>
            <p className="mt-6 text-sm leading-relaxed text-[#F5F1E6]/70">
              <VisitTranslation text="taxi" />
            </p>
          </div>
        </div>

        <section className="mt-12 max-w-2xl" aria-labelledby="visit-cafe-shop">
          <h2 id="visit-cafe-shop" className="gj-section-title"><VisitTranslation text="cafeQ"><AccentText text="A weed shop and a café?" /></VisitTranslation></h2>
          <p className="gj-section-copy mt-3">
            <VisitTranslation text="cafeA" />
          </p>
        </section>


        <section className="mt-16" aria-labelledby="visit-questions">
          <p className="mb-3 font-label-mono text-xs uppercase tracking-[0.2em] text-[#B49B73]"><VisitTranslation text="before" /></p>
          <h2 id="visit-questions" className="gj-display-title"><VisitTranslation text="faq">A few things to <span className="gj-title-accent">know</span>.</VisitTranslation></h2>
          <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            <div>
              <h3 className="gj-section-title"><VisitTranslation text="coffeeQ"><AccentText text="Can I come just for coffee?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation text="coffeeA">Absolutely. You do not need to buy cannabis to visit Grandma Jazz. Come for coffee, loose-leaf tea, a spot to take photographs, music and <strong className="gj-copy-highlight">a slower afternoon</strong> in the Kamala hills. Our coffee uses Chiang Mai beans roasted in Phuket.</VisitTranslation></p>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation text="quizQ"><AccentText text="When is the weekly quiz?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation text="quizA">Every Saturday at 4:20 pm, Phuket time. Our Quiz Session is <strong className="gj-copy-highlight">free to join</strong>. Come with friends or meet your team here. Seating is limited.</VisitTranslation></p>
              <p className="gj-section-copy mt-3"><VisitTranslation text="quizTickets"><strong className="gj-copy-highlight">Each person needs their own free ticket</strong> under their Family name. Not part of the Family yet? You can join on the booking page.</VisitTranslation></p>
              <Link href="/events/" className="gj-cta mt-4"><VisitTranslation text="events" /> <span aria-hidden="true">→</span></Link>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation text="musicQ"><AccentText text="Is there live music every week?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation text="musicA">Live music sessions are <strong className="gj-copy-highlight">occasional</strong>. The regular weekly gathering is our Saturday quiz. Check our events page and Instagram for announced performances.</VisitTranslation></p>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation text="plasticQ"><AccentText text="What does plastic-free mean here?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation text="plasticA">Grandma Jazz has operated as a plastic-free dispensary since opening on 15 January 2023. <strong className="gj-copy-highlight">Refillable tins, bamboo holders and glass bottles</strong> are part of how we put that idea into practice.</VisitTranslation></p>
              <Link href="/products/" className="gj-cta mt-4"><VisitTranslation text="shop" /> <span aria-hidden="true">→</span></Link>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation text="rulesQ"><AccentText text="What are the house rules?" /></VisitTranslation></h3>
              <p className="gj-reading-copy mt-3"><VisitTranslation text="rulesA" /></p>
            </div>
            <div>
              <h3 className="gj-section-title"><VisitTranslation text="checkQ"><AccentText text="How do I check before visiting?" /></VisitTranslation></h3>
              <p className="gj-section-copy mt-3"><VisitTranslation text="checkA">Our usual hours are {BUSINESS_HOURS.display}. Check Google Maps for holiday changes, or message us with questions about your visit or the quiz.</VisitTranslation></p>
              <a href="https://wa.me/66948605652" target="_blank" rel="noopener noreferrer" className="gj-cta mt-4"><VisitTranslation text="ask" /> <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </section>

        <p className="mt-12 text-base leading-relaxed text-[#F5F1E6]/75">
          Want a feel for the place first? <Link href="/events/" className="text-[#B49B73] underline underline-offset-4">See what’s on</Link>,
          {' '}or <Link href="/blogs/visiting-grandma-jazz-a-guide-to-finding-us/" className="text-[#B49B73] underline underline-offset-4">read the full visiting guide</Link>.
        </p>
      </div>
    </article>
  );
}
