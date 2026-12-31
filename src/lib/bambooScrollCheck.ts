// Optional, local-only Safari diagnostics. No network, persistence, identity,
// touch coordinates or browser fingerprint. Nothing runs without ?scrollcheck=1.
type MarkKind='model'|'text';
type ScrollProbe={mark:(kind:MarkKind,progress:number,submitMs?:number)=>void;geometry:(start:number,distance:number)=>void};
declare global {interface Window {__gjScrollCheck?:ScrollProbe}}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const percentile=(xs:number[],p:number)=>xs.length?xs.slice().sort((a,b)=>a-b)[Math.min(xs.length-1,Math.floor(xs.length*p))]:0;
const range=(xs:number[])=>xs.length?Math.round(Math.min(...xs))+'–'+Math.round(Math.max(...xs)):'—';
const fmt=(v:number)=>v.toFixed(1);
export function installBambooScrollCheck(){
 if(new URLSearchParams(location.search).get('scrollcheck')!=='1')return ()=>{};
 let start=0,distance=1,recording=false,frame=0,idle=0,lastScroll=0,lastRaf=0,lastEvent=0,lastY=0,started=0;
 let modelProgress=0,textProgress=0,vertResize=0,vertScroll=0,moving=0,repeatedModel=0,repeatedText=0;
 let rafGaps:number[]=[],eventGaps:number[]=[],steps:number[]=[],modelLag:number[]=[],textLag:number[]=[],modelGaps:number[]=[],textGaps:number[]=[],submit:number[]=[],vvHeight:number[]=[],vvDelta:number[]=[];
 let lastModel=0,lastText=0,previousModel=0,previousText=0;
 const panel=document.createElement('pre');panel.id='gj-bamboo-scrollcheck';panel.setAttribute('aria-hidden','true');
 panel.style.cssText='position:fixed;z-index:2147483647;right:6px;bottom:calc(env(safe-area-inset-bottom,0px) + 5px);max-width:calc(100vw - 12px);margin:0;padding:7px 9px;border:1px solid #777;border-radius:7px;color:#fff;background:#111e;font:10px/1.28 ui-monospace,monospace;white-space:pre-wrap;pointer-events:none;contain:layout paint style;box-shadow:none;text-align:left;';
 panel.textContent='SCROLL CHECK · local only\nSlowly scroll across bamboo, then pause.\nScreenshot the numbers that appear.';document.body.append(panel);
 const near=()=>scrollY>=start-100&&scrollY<=start+distance+100;
 const reset=()=>{recording=true;started=performance.now();lastRaf=lastEvent=lastModel=lastText=0;lastY=scrollY;previousModel=modelProgress;previousText=textProgress;vertResize=vertScroll=moving=repeatedModel=repeatedText=0;rafGaps=[];eventGaps=[];steps=[];modelLag=[];textLag=[];modelGaps=[];textGaps=[];submit=[];vvHeight=[];vvDelta=[];panel.textContent='SCROLL CHECK · measuring…\nKeep scrolling slowly, then pause.';};
 const viewport=()=>{const vv=window.visualViewport;if(vv){vvHeight.push(vv.height);vvDelta.push(vv.pageTop-scrollY);}};
 const report=()=>{
  recording=false;if(frame){cancelAnimationFrame(frame);frame=0;}
  const gap=(xs:number[])=>`${fmt(percentile(xs,.5))}/${fmt(percentile(xs,.95))}`;
  const n=(xs:number[])=>xs.length;
  // Read the computed optical mode only after scrolling has stopped.
  const glass=document.querySelector('.gj-hybrid-track[data-macro-wide=true] .gj-macro-unified-glass');
  const macroBackdrop=glass?getComputedStyle(glass).getPropertyValue('backdrop-filter')||getComputedStyle(glass).getPropertyValue('-webkit-backdrop-filter'):'outside macro';
  panel.textContent=[
   'SCROLL CHECK · only on this device',
   `sample ${fmt((lastScroll-started)/1000)}s · frames ${n(rafGaps)} · scroll ${n(eventGaps)+1}`,
   `rAF ms p50/p95 ${gap(rafGaps)} · >32ms ${rafGaps.filter(v=>v>32).length}`,
   `scroll gap ms ${gap(eventGaps)} · step p95 ${fmt(percentile(steps,.95))}px`,
   `model/text frames ${n(modelLag)}/${n(textLag)} · gap ${gap(modelGaps)}/${gap(textGaps)}`,
   `pose lag p95 model/text ${fmt(percentile(modelLag,.95))}/${fmt(percentile(textLag,.95))}px`,
   `GPU submit p95 ${fmt(percentile(submit,.95))}ms (CPU only)`,
   `moving samples ${moving} · repeat model/text ${repeatedModel}/${repeatedText}`,
   `viewport height ${range(vvHeight)} · resize/scroll ${vertResize}/${vertScroll}`,
   `viewport offset ${range(vvDelta)}px`,
   `macro backdrop ${macroBackdrop} · screenshot this`,
  ].join('\n');
 };
 const tick=(now:number)=>{frame=0;if(!recording)return;if(lastRaf)rafGaps.push(now-lastRaf);lastRaf=now;const y=scrollY;if(y!==lastY){moving++;steps.push(Math.abs(y-lastY));if(modelProgress===previousModel)repeatedModel++;if(textProgress===previousText)repeatedText++;}lastY=y;previousModel=modelProgress;previousText=textProgress;viewport();if(now-started<20000)frame=requestAnimationFrame(tick);else report();};
 const onScroll=()=>{if(!near()){if(recording)report();return;}const now=performance.now();if(!recording)reset();if(lastEvent)eventGaps.push(now-lastEvent);lastEvent=lastScroll=now;if(!frame)frame=requestAnimationFrame(tick);clearTimeout(idle);idle=window.setTimeout(report,500);};
 const onVvResize=()=>{if(recording){vertResize++;viewport();}},onVvScroll=()=>{if(recording){vertScroll++;viewport();}};
 const probe:ScrollProbe={geometry(s,d){start=s;distance=Math.max(1,d);},mark(kind,p,ms){if(kind==='model')modelProgress=p;else textProgress=p;if(!recording)return;const now=performance.now(),lag=Math.abs(clamp((scrollY-start)/distance)-p)*distance;if(kind==='model'){modelLag.push(lag);if(lastModel)modelGaps.push(now-lastModel);lastModel=now;if(ms!==undefined)submit.push(ms);}else{textLag.push(lag);if(lastText)textGaps.push(now-lastText);lastText=now;}}};
 window.__gjScrollCheck=probe;window.addEventListener('scroll',onScroll,{passive:true});window.visualViewport?.addEventListener('resize',onVvResize,{passive:true});window.visualViewport?.addEventListener('scroll',onVvScroll,{passive:true});
 return ()=>{if(window.__gjScrollCheck===probe)delete window.__gjScrollCheck;window.removeEventListener('scroll',onScroll);window.visualViewport?.removeEventListener('resize',onVvResize);window.visualViewport?.removeEventListener('scroll',onVvScroll);clearTimeout(idle);if(frame)cancelAnimationFrame(frame);panel.remove();};
}
