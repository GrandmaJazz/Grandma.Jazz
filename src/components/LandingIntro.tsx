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
import type { SiteLanguage } from '../../shared/site/siteLocale';


// Preserve the exact localized copy and accent while letting each visible
// word float into its natural line. Scripts without space-delimited words
// keep their native shaping and wrapping.
function MotionCopy({text,accent=false}:{text:string;accent?:boolean}) {
  if(/[\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF\u0600-\u06FF]/u.test(text)) return <MarkedCopy text={text} accent={accent}/>;
  const [start,marked,end]=text.split(/\[([^\]]+)\]/);
  const plain=marked?start+marked+(end||''):text;
  const from=marked?start.length:-1,to=marked?from+marked.length:-1;
  return <>{Array.from(plain.matchAll(/[^\s]+|\s+/gu)).map((m,i)=>{
    const word=m[0],a=m.index!,b=a+word.length;
    if(/^\s+$/u.test(word))return word;
    const x=Math.max(a,from),y=Math.min(b,to);
    const part=x<y? <>{plain.slice(a,x)}{accent?<span className="gj-title-accent">{plain.slice(x,y)}</span>:<strong className="gj-copy-highlight">{plain.slice(x,y)}</strong>}{plain.slice(y,b)}</>:word;
    return <span key={i} data-macro-word>{part}</span>;
  })}</>;
}

// Three thoughts correspond to the roof, the individually fitted joint,
// and the closed, reusable signature holder. Keep the existing site title.
const bambooStory:Record<SiteLanguage,readonly string[]>={
 en:[
  'One shoot of bamboo, a little piece of Thailand.',
  '[Nature made] the shape. We made the fit.',
  'Our signature holder replaces disposable plastic tubes with something [made to keep].'
 ],
 th:[
  'จากไผ่เพียงลำเดียว สู่ชิ้นเล็ก ๆ ของเมืองไทย',
  '[ธรรมชาติสร้าง]รูปทรง เราทำให้ประกบกันพอดี',
  'กระบอกไม้ไผ่ซิกเนเจอร์ของเราใช้แทนหลอดพลาสติกแบบใช้แล้วทิ้ง [ทำมาให้ใช้ซ้ำ]'
 ],
 ru:[
  'Один стебель бамбука — маленькая частичка Таиланда.',
  '[Природа создала] форму. Мы подогнали детали.',
  'Наш фирменный футляр заменяет одноразовые пластиковые трубки. Он [создан надолго].'
 ],
 'zh-Hans':[
  '一根竹子，承载一份泰国风情。',
  '[形状由大自然赋予]，契合由我们打磨。',
  '我们的标志性竹筒替代一次性塑料管，[为长久使用而制]。'
 ],
 es:[
  'Un tallo de bambú, un pequeño pedazo de Tailandia.',
  '[La naturaleza le dio] la forma. Nosotros, el ajuste.',
  'Nuestro estuche distintivo sustituye los tubos de plástico desechables por algo [hecho para durar].'
 ]
};

// Keep meaningful groups together; the narrower phone column gets one
// intentional phrase per row instead of leaving a stray word at the end.
const englishLines=[
 [['One shoot','of bamboo,'],['a little piece','of Thailand.']],
 [['[Nature made]','the shape.'],['We made','the fit.']],
 [['Our signature','holder replaces'],['disposable','plastic tubes'],['with something','[made to keep].']]
] as const;
function EditorialLines({index}:{index:number}){
 return <>{englishLines[index].map((phrase,i)=>
  <span className="gj-macro-phrase" key={i}>
   {phrase.map((line,j)=><span className="gj-macro-narrow-line" key={j}><MotionCopy text={line}/>{j<phrase.length-1?' ':null}</span>)}
   {i<englishLines[index].length-1?' ':null}
  </span>
 )}</>;
}

export default function LandingIntro() {
  const { language } = useSiteLanguage();
  const strings = homeCopy(language).intro;
  const textBeats=bambooStory[language];
  const { group: pressRef, phase: pressPhase } = useLogoPulse(3);
  return (
    <section className="relative bg-[#181818] w-full">
      <BambooMacroStage alt={strings.bambooAlt}>

      <div className="gj-macro-copy-inner">
        <p className="gj-macro-eyebrow font-label-mono uppercase tracking-[0.2em]">{strings.eyebrow}</p>
        <div className="gj-macro-ribbon">
        <div className="gj-macro-beat gj-macro-title-beat" data-macro-beat="0">
          <h2 className="gj-display-title">
            <MotionCopy text={strings.heading} accent />
          </h2>
        </div>
        {textBeats.map((beat,index) => (
          <div className="gj-macro-beat gj-macro-text-beat" key={index} data-macro-beat={index+1}>
            <p className="gj-home-copy text-[#F5F1E6]/85">
              {language==='en'?<EditorialLines index={index}/>:<MotionCopy text={beat} />}
            </p>
          </div>
        ))}
        <div className="gj-macro-beat gj-macro-press-beat" data-macro-beat={textBeats.length+1}>
          {/* Press recognition arrives as its own three-part beat before the actions. */}
          <div className="shrink-0 max-w-6xl mx-auto w-full flex flex-col items-center">
            <div className="gj-divider w-full max-w-md border-t" />
            <p className="font-label-mono text-[#e3dcd4]/45 text-[10px] sm:text-[11px] uppercase tracking-[0.28em] mt-8 sm:mt-10 mb-5 sm:mb-7">
              {strings.press}
            </p>
            <div ref={pressRef} className="gj-macro-press-row flex w-full max-w-md flex-row items-center justify-center gap-x-4 min-[375px]:gap-x-6 sm:gap-x-10 lg:gap-x-12">
              <a
                data-macro-stagger="press-0"
                href="https://headmagazine.com/the-quiet-revolution-of-grandma-jazz/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex gj-press-logo"
                style={{ '--gj-footer-brand': '#C99677' } as CSSProperties}
              >
                <Image src="/images/press/head-magazine-official.png" alt="head Magazine" width={766} height={312} className="h-5 min-[375px]:h-6 sm:h-9 w-auto object-contain opacity-0" />
                <span aria-hidden="true" className="gj-press-mark gj-footer-icon pointer-events-none absolute inset-0" data-pulse={pressPhase(0)} style={{ mask: 'url(/images/press/head-magazine-official.png) center / contain no-repeat' }} />
              </a>
              <a
                data-macro-stagger="press-1"
                href="https://hightimes.com/dispensaries/grandma-jazz-worlds-first-plastic-free-dispensary/"
                target="_blank"
                rel="noopener noreferrer"
                className="relative inline-flex gj-press-logo"
                style={{ '--gj-footer-brand': '#ED1C24' } as CSSProperties}
              >
                <Image src="/images/press/high-times-official.png" alt="High Times" width={2155} height={523} className="h-6 min-[375px]:h-7 sm:h-10 w-auto object-contain opacity-0" />
                <span aria-hidden="true" className="gj-press-mark gj-footer-icon pointer-events-none absolute inset-0" data-pulse={pressPhase(1)} style={{ mask: 'url(/images/press/high-times-official.png) center / contain no-repeat' }} />
              </a>
              <a
                data-macro-stagger="press-2"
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
        <div className="gj-macro-beat gj-macro-action-beat" data-macro-beat={textBeats.length+2}>
          <div className="gj-macro-actions flex flex-wrap items-start gap-3">
                    <Link
                      href={visitPath(language)}
                      data-macro-stagger="action-0"
                      data-gj-primary="true"
                      className="font-label-mono text-[#B49B73] text-xs sm:text-sm uppercase tracking-[0.2em] border-[1.5px] border-[#B49B73]/70 hover:bg-[#B49B73] hover:text-[#0A0A0A] hover:border-[#B49B73] rounded-box px-6 py-3 sm:px-8 sm:py-4 transition-all duration-200 ease-out normal-case will-change-transform hover:-translate-y-px active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B49B73]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#181818]"
                    >
                      {strings.visit}
                    </Link>
                    <Link
                      href="/products/"
                      data-macro-stagger="action-1"
                      className="font-label-mono text-[#F5F1E6]/50 hover:text-[#F5F1E6]/85 text-xs sm:text-sm uppercase tracking-[0.2em] border-[1.5px] border-[#F5F1E6]/20 hover:border-[#F5F1E6]/45 rounded-box px-6 py-3 sm:px-8 sm:py-4 transition-all duration-200 ease-out normal-case will-change-transform hover:-translate-y-px active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5F1E6]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#181818]"
                    >
                      {strings.shop}
                    </Link>
          </div>
        </div>
        </div>
      </div>
      </BambooMacroStage>
    </section>
  );
}
