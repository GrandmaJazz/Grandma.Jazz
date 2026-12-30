'use client';
import Link from 'next/link';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import { useLogoPulse } from '../../shared/site/useLogoPulse';
import '../../shared/site/site-chrome.css';
import BambooMacroStage from './BambooMacroStage';
import { homeCopy } from '../../shared/site/homeLocale';
import { MarkedCopy } from '../../shared/site/MarkedCopy';
import { useSiteLanguage } from '../../shared/site/useSiteLanguage';
import { visitPath } from '../../shared/site/visitLocale';

export default function LandingIntro() {
  const { language } = useSiteLanguage();
  const strings = homeCopy(language).intro;
  const textBeats = language === 'th'
    ? strings.copy.split(/(?= เราไม่ใช้| คาเฟ่เล็ก ๆ)/).map(s => s.trim()).filter(Boolean)
    : (strings.copy.match(/[^.!?。]+[.!?。]*/g) || [strings.copy]).map(s => s.trim()).filter(Boolean);
  const { group: pressRef, phase: pressPhase } = useLogoPulse(3);
  return (
    <section className="relative bg-[#181818] w-full">
      <BambooMacroStage alt={strings.bambooAlt}>

      <div className="gj-macro-copy-inner">
        <div className="gj-macro-beat gj-macro-title-beat" data-macro-beat="0">
          <p className="font-label-mono text-[#F5F1E6]/45 text-[10px] sm:text-[11px] uppercase tracking-[0.2em]">
            {strings.eyebrow}
          </p>
          <h2 className="gj-display-title mt-4 sm:mt-6">
            <MarkedCopy text={strings.heading} accent />
          </h2>
        </div>
        {textBeats.map((beat,index) => (
          <div className="gj-macro-beat gj-macro-text-beat" key={index} data-macro-beat={index+1}>
            <p className="gj-home-copy text-[#F5F1E6]/85">
              <MarkedCopy text={beat} />
            </p>
          </div>
        ))}
        <div className="gj-macro-beat gj-macro-action-beat" data-macro-beat={textBeats.length+1}>
          <div className="gj-macro-actions flex flex-wrap items-start gap-3">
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
          {/* The original press band arrives with the calls to action. */}
          <div className="shrink-0 max-w-6xl mx-auto w-full flex flex-col items-center">
            <div className="gj-divider w-full max-w-md border-t" />
            <p className="font-label-mono text-[#e3dcd4]/45 text-[10px] sm:text-[11px] uppercase tracking-[0.28em] mt-8 sm:mt-10 mb-5 sm:mb-7">
              {strings.press}
            </p>
            <div ref={pressRef} className="gj-macro-press-row flex w-full max-w-md flex-row items-center justify-center gap-x-4 min-[375px]:gap-x-6 sm:gap-x-10 lg:gap-x-12">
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
      </div>
      </BambooMacroStage>
    </section>
  );
}
