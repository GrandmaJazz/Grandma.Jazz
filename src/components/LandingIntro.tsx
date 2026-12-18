'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { useLogoPulse } from '../../shared/site/useLogoPulse';
import '../../shared/site/site-chrome.css';
import './landing-bamboo.css';
import { useBambooClose } from './useBambooClose';

/** Homepage introduction. The copy and actions stay pinned while the bamboo
 * closes and leaves, with an original photo fallback until the art is ready. */
// The bamboo cut-out's true proportions. The spacer below must match them
// exactly or the layer and the gap it fills drift apart.
const BAMBOO_RATIO = '428 / 1471';
// Shared sizing for the bamboo and its spacer — kept in one place so the two
// can never disagree.
// Phone sizing is keyed to viewport HEIGHT, not width — that is what decides
// whether the bamboo, the words and the press band still fit one screen. A
// tall phone gets the bigger bamboo; a short one (an SE, a phone with the
// browser chrome showing) stays smaller so nothing gets squeezed off.
// All bamboo sizing lives in globals.css as `.gj-bamboo`, keyed to viewport
// HEIGHT as well as width — height is what decides whether the bamboo, the
// words and the press band still fit one screen on a phone. It is a plain CSS
// class rather than Tailwind variants because two competing arbitrary media
// variants fight over source order, and the desktop rule kept losing.
const BAMBOO_SIZE = 'gj-bamboo';
const BAMBOO_SIZES = '(max-width: 1023px) 23vw, 180px';

import { homeCopy } from '../../shared/site/homeLocale';
import { MarkedCopy } from '../../shared/site/MarkedCopy';
import { useSiteLanguage } from '../../shared/site/useSiteLanguage';
import { visitPath } from '../../shared/site/visitLocale';

export default function LandingIntro() {
  const { language } = useSiteLanguage();
  const strings = homeCopy(language).intro;
  const trackRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liftRef = useRef<HTMLDivElement>(null);
  const gpuRef = useRef<HTMLCanvasElement>(null);
  const { group: pressRef, phase: pressPhase } = useLogoPulse(3);
  useBambooClose(trackRef, screenRef, spacerRef, canvasRef, liftRef, gpuRef);

  return (
    <section className="relative bg-[#181818] w-full">

      {/* The track grows only after the first measurement. Without JS the
          original still and opening copy remain in the normal page flow. */}
      <div ref={trackRef} className="gj-bamboo-track relative">

        {/* ── The pinned layer: everything that holds still ─────────────── */}
        <div ref={screenRef} className="sticky top-0 min-h-[100svh] w-full flex flex-col px-6 sm:px-10 pt-20 pb-4 sm:pb-8">

          <div className="flex-1 flex items-center pb-6 sm:pb-8">
            <div className="max-w-6xl mx-auto w-full">

              {/* On desktop the statement sits left of the bamboo and the
                  supporting line + actions sit right of it; on mobile they
                  stack, product leading on top so it lands first. */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-y-4 sm:gap-y-7 gap-x-8 lg:gap-x-12">

                {/* Left of the bamboo — eyebrow + the statement */}
                <div className="order-2 lg:order-1 flex flex-col items-center lg:items-end text-center lg:text-right">
                  <p className="font-label-mono text-[#F5F1E6]/45 text-[10px] sm:text-[11px] uppercase tracking-[0.2em]">
                    {strings.eyebrow}
                  </p>
                  <h2 className="gj-display-title mt-4 sm:mt-6">
                    <MarkedCopy text={strings.heading} accent />
                  </h2>
                </div>

                {/* The bamboo's seat. Holds exactly the space the bamboo
                    occupies so the layout is identical to having it here —
                    the bamboo itself lives in the scrolling layer below. */}
                <div
                  ref={spacerRef}
                  style={{ aspectRatio: BAMBOO_RATIO }}
                  className={`gj-bamboo-seat relative order-1 lg:order-2 flex-shrink-0 mx-auto ${BAMBOO_SIZE}`}
                >
                  <Image src="/images/bamboo-hero.webp" alt={strings.bambooAlt} width={428} height={1471}
                    priority sizes={BAMBOO_SIZES} className="gj-bamboo-still select-none drop-shadow-2xl" draggable={false} />
                  <canvas ref={canvasRef} width={128} height={586} className="gj-bamboo-close-art" aria-hidden="true" />
                  <canvas ref={gpuRef} width={128} height={586} className="gj-bamboo-close-art gj-bamboo-gpu" aria-hidden="true" />
                  <span className="gj-bamboo-hover-cap" aria-hidden="true" />
                  <span className="gj-bamboo-hover-tube" aria-hidden="true" />
                </div>

                {/* Right of the bamboo — supporting line + the two actions */}
                <div className="order-3 flex flex-col items-center lg:items-start text-center lg:text-left">
                  <p className="gj-home-copy text-[#F5F1E6]/55 max-w-xs">
                    <MarkedCopy text={strings.copy} />
                  </p>

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-3 mt-6 sm:mt-8">
                    <Link
                      href={visitPath(language)}
                      data-gj-primary="true"
                      className="font-label-mono text-[#B49B73] text-xs sm:text-sm uppercase tracking-[0.2em] border-[1.5px] border-[#B49B73]/70 hover:bg-[#B49B73] hover:text-[#0A0A0A] hover:border-[#B49B73] rounded-box px-6 py-3 sm:px-8 sm:py-4 transition-all duration-200 ease-out normal-case will-change-transform hover:-translate-y-px active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B49B73]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#181818]"
                    >
                      {strings.visit}
                    </Link>
                    <Link
                      href="/products/"
                      className="font-label-mono text-[#F5F1E6]/50 hover:text-[#F5F1E6]/85 text-xs sm:text-sm uppercase tracking-[0.2em] border-[1.5px] border-[#F5F1E6]/20 hover:border-[#F5F1E6]/45 rounded-box px-6 py-3 sm:px-8 sm:py-4 transition-all duration-200 ease-out normal-case will-change-transform hover:-translate-y-px active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F1E6]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#181818]"
                    >
                      {strings.shop}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── The base of the screen: one thin rule, then the proof. Held
              still through the whole pin, and the last thing before the page
              takes over — so there is no gap to fall into. */}
          <div className="shrink-0 max-w-6xl mx-auto w-full flex flex-col items-center">
            <div className="gj-divider w-full max-w-md border-t" />
            <p className="font-label-mono text-[#e3dcd4]/45 text-[10px] sm:text-[11px] uppercase tracking-[0.28em] mt-8 sm:mt-10 mb-5 sm:mb-7">
              {strings.press}
            </p>
            <div ref={pressRef} className="flex w-full max-w-md flex-row items-center justify-center gap-x-4 min-[375px]:gap-x-6 sm:gap-x-10 lg:gap-x-12">
              <a
                href="https://headmagazine.com/the-quiet-revolution-of-grandma-jazz/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex gj-press-logo"
                style={{ '--gj-footer-brand': '#C99677' } as CSSProperties}
              >
                <Image src="/images/press/head-magazine.png" alt="head Magazine" width={536} height={200} className="h-5 min-[375px]:h-6 sm:h-9 w-auto object-contain opacity-0" />
                <span aria-hidden="true" className="gj-press-mark gj-footer-icon pointer-events-none absolute inset-0" data-pulse={pressPhase(0)} style={{ mask: 'url(/images/press/head-magazine.png) center / contain no-repeat' }} />
              </a>
              <a
                href="https://hightimes.com/dispensaries/grandma-jazz-worlds-first-plastic-free-dispensary/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex gj-press-logo"
                style={{ '--gj-footer-brand': '#ED1C24' } as CSSProperties}
              >
                <Image src="/images/press/high-times.png" alt="High Times" width={1339} height={305} className="h-6 min-[375px]:h-7 sm:h-10 w-auto object-contain opacity-0" />
                <span aria-hidden="true" className="gj-press-mark gj-footer-icon pointer-events-none absolute inset-0" data-pulse={pressPhase(1)} style={{ mask: 'url(/images/press/high-times.png) center / contain no-repeat' }} />
              </a>
              <a
                href="https://skunkglobalmarijuanaculture.com/cannabis-world-news/grandma-jazz-a-legacy-continued/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex gj-press-logo"
                style={{ '--gj-footer-brand': '#FFFFFF' } as CSSProperties}
              >
                <Image src="/images/press/skunk.png" alt="Skunk" width={445} height={171} className="h-5 min-[375px]:h-6 sm:h-9 w-auto object-contain opacity-0" />
                <span aria-hidden="true" className="gj-press-mark gj-footer-icon pointer-events-none absolute inset-0" data-pulse={pressPhase(2)} style={{ mask: 'url(/images/press/skunk.png) center / contain no-repeat' }} />
              </a>
            </div>
          </div>
        </div>
        <div className="gj-bamboo-join-stop" aria-hidden="true" />
        <div ref={liftRef} className="gj-bamboo-native-lift" aria-hidden="true" />
      </div>
    </section>
  );
}
