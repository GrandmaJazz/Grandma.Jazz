'use client';

import { homeCopy } from '../../shared/site/homeLocale';
import { MarkedCopy } from '../../shared/site/MarkedCopy';
import { useSiteLanguage } from '../../shared/site/useSiteLanguage';
import Image from 'next/image';
import Link from 'next/link';

export default function GarmentsTeaser() {
  const strings = homeCopy(useSiteLanguage().language).garments;
  return (
    <section aria-labelledby="garments-teaser-title" className="px-6 pt-2 pb-14 text-center sm:pt-4 sm:pb-20">
      <h2 id="garments-teaser-title" className="gj-section-title text-balance">
        <MarkedCopy text={strings.heading} accent />
      </h2>
      <p className="gj-section-copy mx-auto mt-3 max-w-sm text-pretty">
        <MarkedCopy text={strings.copy} />
      </p>
      <Link
        href="/garments/"
        prefetch={false}
        aria-label={strings.cta}
        className="gj-cta group mt-5"
      >
        <Image
          src="/images/garments.png"
          alt=""
          width={1031}
          height={218}
          className="h-5 w-auto sm:h-6 group-active:brightness-0 group-data-[touch-pressed=true]:brightness-0 [@media(hover:hover)]:group-hover:brightness-0 motion-safe:transition-[filter] motion-safe:duration-200"
        />
      </Link>
    </section>
  );
}
