import { SITE_TYPOGRAPHY_CSS } from '../../shared/site/typography';
import MusicPlayer from '@/components/MusicPlayer';
//layout.tsx
import { ClientBody } from "./ClientBody";
import "./globals.css";
import "../../shared/site/buttons.css";
import BootHandoff from "@/components/BootHandoff";
import ConditionalHeader from "@/components/ConditionalHeader"; // เปลี่ยนจาก Header เป็น ConditionalHeader
import ConditionalFooter from "@/components/ConditionalFooter";
import {
  ppEditorialUltralight,
  ppEditorialUltralightItalic,
  roboto,
  robotoMono,
  suisseIntl,
  suisseIntlMono,
} from "@/lib/fonts";
import type { Metadata, Viewport } from "next";
import SectionTabIcon from "@/components/SectionTabIcon";
import { sectionIconMetadata } from "@/lib/sectionIcons";
import PrivacyChoices from "@/components/PrivacyChoices";
import {
  BUSINESS_HOURS,
  GOOGLE_MAPS_URL,
  YOUTUBE_CHANNEL_URL,
} from "@/lib/businessDetails";

export const metadata: Metadata = {
  title: {
    default: "Grandma Jazz | Independent Hillside Café in Kamala, Phuket",
    template: "%s | Grandma Jazz",
  },
  description:
    "An independent hillside café in Kamala, Phuket, with locally roasted coffee, loose-leaf tea, vintage interiors, music and mountain views. Come just for coffee. Plastic-free since 2023.",
  keywords:
    "coffee shop Kamala, café Kamala, coffee Phuket, cannabis café Phuket, plastic-free dispensary, weed shop Kamala, cannabis dispensary Phuket, jazz cafe Phuket, Kamala cannabis, organic cannabis Thailand, Grandma Jazz",
  authors: [{ name: "Grandma Jazz" }],
  creator: "Grandma Jazz",
  publisher: "Grandma Jazz",

  // Robots - Allow search engines to index
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  // Icons and install metadata are shared with section navigation.
  ...sectionIconMetadata(false),

  // Open Graph
  openGraph: {
    title: "Grandma Jazz | Independent Hillside Café in Kamala, Phuket",
    description:
      "An independent hillside café in Kamala, Phuket, with locally roasted coffee, loose-leaf tea, vintage interiors, music and mountain views. Come just for coffee. Plastic-free since 2023.",
    url: "https://www.grandmajazz.com",
    siteName: "Grandma Jazz",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Grandma Jazz — coffee and cannabis café in Kamala, Phuket",
      },
    ],
    locale: "en_US",
    type: "website",
  },

  // Twitter
  twitter: {
    card: "summary_large_image",
    site: "@grandma_jazz",
    creator: "@grandma_jazz",
    title: "Grandma Jazz | Independent Hillside Café in Kamala, Phuket",
    description:
      "An independent café in the Kamala hills, with Phuket-roasted coffee, vintage interiors, music and mountain views.",
    images: ["/images/twitter-image.jpg"],
  },

  // Canonical URL
  metadataBase: new URL("https://www.grandmajazz.com"),
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#181818",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style>{SITE_TYPOGRAPHY_CSS}</style>
        {/* Preconnect to external domains */}
        {/* PERF: album covers + card data come from S3 and the API on a cold
            connection ~2s into the page. Warming DNS/TLS here shaves the
            handshake off the first cover request. */}
        <link
          rel="preconnect"
          href="https://grandma-jazz-uploads.s3.ap-southeast-2.amazonaws.com"
        />
        <link rel="preconnect" href="https://grandma-jazz-api.onrender.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://www.gstatic.com" />

        {/* Critical boot-screen CSS — inlined so it needs no extra request and
            applies on the very first paint. See BootHandoff.tsx for why. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
.gj-picker-shade{opacity:0;transition:opacity .18s ease-out}
.gj-picker-shade[data-gj-picker-loading]{opacity:1;transition:none}
#gj-boot{position:fixed;inset:0;z-index:2147483000;background:#000;display:grid;place-items:center}
#gj-boot.gj-boot--picker{background:transparent;pointer-events:none}
#gj-boot.gj-boot--picker #gj-boot-msg{display:none}
#gj-boot.gj-boot--done{opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s ease-out,visibility 0s linear .18s}
#gj-boot .gj-boot-mark{width:min(120px,32vw,30vh);aspect-ratio:1;filter:contrast(1.025);background:center/contain no-repeat url(/motion/Grandma-Jazz-Record-240.webp);animation:gj-record-in .15s ease-out .5s both}
#gj-boot.gj-boot--done .gj-boot-mark{animation-play-state:paused}
#gj-boot video{display:block;width:100%;height:100%;opacity:0;transition:opacity .14s ease-out}
#gj-boot video.gj-playing{opacity:1}
@keyframes gj-record-in{from{opacity:0}to{opacity:1}}
#gj-boot-msg{display:none;position:absolute;left:50%;transform:translateX(-50%);top:calc(50% + 70px);width:100%;max-width:22rem;padding:0 1.5rem;text-align:center;color:#F5F1E6;font-size:.95rem;line-height:1.5}
#gj-boot-msg.gj-show{display:block;opacity:.85}
#gj-boot-msg button{margin-top:.9rem;padding:.55rem 1.4rem;border:1px solid rgba(245,241,230,.5);border-radius:999px;background:transparent;color:#F5F1E6;font:inherit;cursor:pointer;transition:all .2s ease-out}
#gj-boot-msg button:hover{background:rgba(245,241,230,.1);transform:translateY(-1px)}
#gj-boot-msg button:active{transform:scale(.97)}
@media (prefers-reduced-motion:reduce){
  .gj-picker-shade,#gj-boot.gj-boot--done{transition:none}
  #gj-boot .gj-boot-mark{animation-duration:0s}
  #gj-boot video{display:none}
}
`,
          }}
        />

        {/* Structured Data for Google Search */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": ["CafeOrCoffeeShop", "Store"],
              "@id": "https://www.grandmajazz.com/#business",
              name: "Grandma Jazz",
              alternateName: "Grandma Jazz Cannabis Café",
              description:
                "An independent hillside café in Kamala, Phuket, with Phuket-roasted coffee, loose-leaf tea, vintage interiors, mountain views and music. Guests are welcome to visit just for coffee. Plastic-free dispensary since 2023.",
              slogan: "You can't get higher than high.",
              url: "https://www.grandmajazz.com",
              logo: "https://www.grandmajazz.com/icons/GrandmaJazz.webp",
              image: "https://www.grandmajazz.com/images/og-image.jpg",
              telephone: "+66948605652",
              address: {
                "@type": "PostalAddress",
                streetAddress: "13/20 Moo 6",
                addressLocality: "Kamala",
                addressRegion: "Phuket",
                postalCode: "83150",
                addressCountry: "TH",
              },
              geo: {
                "@type": "GeoCoordinates",
                latitude: 7.9431224,
                longitude: 98.2781763,
              },
              hasMap: GOOGLE_MAPS_URL,
              openingHoursSpecification: [
                {
                  "@type": "OpeningHoursSpecification",
                  dayOfWeek: BUSINESS_HOURS.days,
                  opens: BUSINESS_HOURS.opens,
                  closes: BUSINESS_HOURS.closes,
                },
              ],
              servesCuisine: "Coffee, Tea",
              priceRange: "$$",
              currenciesAccepted: "THB",
              paymentAccepted: "Cash, PromptPay, Credit Card",
              sameAs: [
                "https://www.instagram.com/grandmajazzphuket",
                "https://www.facebook.com/Grandmajazzphuket",
                "https://x.com/grandma_jazz",
                YOUTUBE_CHANNEL_URL,
              ],
            }),
          }}
        />
      </head>
      <body
        className={`${suisseIntl.variable} ${suisseIntlMono.variable} ${ppEditorialUltralight.variable} ${ppEditorialUltralightItalic.variable} ${roboto.variable} ${robotoMono.variable} bg-telepathic-black text-white min-h-screen flex flex-col`}
      >
        {/* The same record stays mounted from first paint through album readiness. */}
        <div id="gj-boot" role="status" aria-label="Loading Grandma Jazz">
          <div className="gj-boot-mark" aria-hidden="true">
            <video muted playsInline loop preload="none" tabIndex={-1} />
          </div>
          <div id="gj-boot-msg">
            This is taking longer than usual.
            <br />
            <button type="button" data-gj-reload="1">
              Reload
            </button>
          </div>
        </div>

        {/* Watchdog: if React never mounts, retry ONCE automatically, then offer
            a manual reload — rather than leaving a dead black screen. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var K='gj-boot-retry';function ss(){try{return window.sessionStorage}catch(e){return null}}
document.addEventListener('click',function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute('data-gj-reload')){location.reload()}},true);
setTimeout(function(){if(window.__gjBooted)return;var s=ss();var tried=null;try{tried=s&&s.getItem(K)}catch(e){}
if(!tried){try{s&&s.setItem(K,'1')}catch(e){}location.reload();return}
var m=document.getElementById('gj-boot-msg');if(m)m.className='gj-show'},12000)})();`,
          }}
        />

        <noscript>
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 2147483001,
              background: "#0A0A0A",
              color: "#F5F1E6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "2rem",
            }}
          >
            Grandma Jazz — a plastic-free cannabis caf&eacute; in Kamala,
            Phuket.
            <br />
            Please enable JavaScript to view the site, or call +66 94 860 5652.
          </div>
        </noscript>

        <ClientBody>
          <BootHandoff />
          <ConditionalHeader />
          <main className="flex-1" role="main" aria-label="Main content">
            {children}
          </main>
          <PrivacyChoices />
          <ConditionalFooter />
          <MusicPlayer />
          <SectionTabIcon />
        </ClientBody>
      </body>
    </html>
  );
}
