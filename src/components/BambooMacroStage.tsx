'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import './bamboo-macro.css';
import dynamic from 'next/dynamic';
import type {HybridApi} from './BambooHybridView';
import {bambooEntryProgress,bambooRotationProgress} from '../lib/bambooStoryTurn';
import {installBambooScrollCheck} from '../lib/bambooScrollCheck';
const BambooHybridView=dynamic(()=>import('./BambooHybridView'),{ssr:false});

const ROOT = '/images/bamboo-roof';
const W=300,H=960;
const clamp=(v:number,min=0,max=1)=>Math.min(max,Math.max(min,v));

export default function BambooMacroStage({ alt, children }: { alt: string, children: ReactNode }) {
 const trackRef=useRef<HTMLDivElement>(null), pinRef=useRef<HTMLDivElement>(null);
 const viewRef=useRef<HybridApi|null>(null);
 const progressRef=useRef(0),rotationProgressRef=useRef(0);
 const exploreChangeRef=useRef<((active:boolean)=>void)|null>(null);
 const [mountModel,setMountModel]=useState(false);
 const [failed,setFailed]=useState(false);

 useEffect(()=>{
   // Warm the renderer before the visitor reaches the bamboo, once the
   // music intro ends. The lightweight poster remains visible until frame one.
   const track=trackRef.current;
   if(!track)return;
   const home=track.closest('#gj-home-content');
   const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   let near=false,loaded=false;
   const check=()=>{
     if(motion.matches){setFailed(true);return;}
     if(!loaded&&near&&home?.getAttribute('data-intro-active')!=='true'){
       loaded=true;setMountModel(true);proximity.disconnect();intro.disconnect();window.removeEventListener('scroll',check);
     }
   };
   const proximity=new IntersectionObserver(entries=>{near=entries.some(e=>e.isIntersecting);check();},{rootMargin:'0px 0px 180% 0px'});
   proximity.observe(track);
   const intro=new MutationObserver(check);if(home)intro.observe(home,{attributes:true,attributeFilter:['data-intro-active']});
   motion.addEventListener('change',check);window.addEventListener('scroll',check,{passive:true});check();
   return()=>{proximity.disconnect();intro.disconnect();motion.removeEventListener('change',check);window.removeEventListener('scroll',check);};
 },[]);

 useEffect(()=>{
   const track=trackRef.current,pin=pinRef.current;
   if (!track||!pin) return;
   const removeScrollCheck=installBambooScrollCheck();
   const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   let disposed=false,visible=false,raf=0,start=0,distance=1;
   let headerHeight=90,viewportHeight=1,desiredProgress=0,paintedProgress=-1,desiredRotationProgress=0,paintedRotationProgress=-1;
   let exploring=false,copyPainted=-1,playFrom=0,playStart=0;
   let sampledY=NaN,lastNativeMotion=-Infinity,touching=false;
   const nativeIdleMs=220;
   const playDuration=1200;
   const ribbon=track.querySelector<HTMLElement>('.gj-macro-ribbon');
   const beats=Array.from(track.querySelectorAll<HTMLElement>('[data-macro-beat]'));
   // Every visible line owns a single translation. Words in that line stay typeset as a unit.
   let lines:Array<{beat:HTMLElement;property:string;beatIndex:number;relativeY:number}>=[];
   let stagger:Array<{el:HTMLElement;beatIndex:number;row:number;rows:number}>=[];
   let stackCenters=new Map<number,number[]>();
   let centers:number[]=[],halfHeights:number[]=[];
   let totalTravel=1,measurementKey='';
   // Repeated identical inline writes force WebKit style invalidation, even
   // when a word is parked outside its entrance/exit zone. Cache exact values.
   const styles=new WeakMap<HTMLElement,Map<string,string>>();
   function write(el:HTMLElement,name:string,value:string){
     let values=styles.get(el);if(!values){values=new Map();styles.set(el,values);}
     if(values.get(name)===value)return;
     values.set(name,value);el.style.setProperty(name,value);
   }
   function setData(el:HTMLElement,key:string,value:string){
     if(el.dataset[key]!==value)el.dataset[key]=value;
   }
   const pressIndex=beats.findIndex(b=>b.classList.contains('gj-macro-press-beat'));
   const actionIndex=beats.findIndex(b=>b.classList.contains('gj-macro-action-beat'));
   function offsetInRibbon(el:HTMLElement){
     let y=0;
     for(let node:HTMLElement|null=el;node&&node!==ribbon;node=node.offsetParent as HTMLElement|null)y+=node.offsetTop;
     return y;
   }
   function measureWords(){
     if(!ribbon||!beats.length)return;
     viewportHeight=pin!.offsetHeight;
     lines=[];
     stagger=[];
     stackCenters=new Map();
     centers=[];halfHeights=[];
     let cursor=0,previousTop=0;
     for(const [beatIndex,beat] of beats.entries()){
       // Measure natural line wrapping at the current viewport/font size;
       // never split words or manually force a row that won't fit on a phone.
       const groups:Array<{top:number;elements:HTMLElement[]}>= [];
       for(const el of beat.querySelectorAll<HTMLElement>('[data-macro-word]')){
         const top=offsetInRibbon(el);
         const row=groups.find(g=>Math.abs(g.top-top)<8);
         if(row)row.elements.push(el);
         else groups.push({top,elements:[el]});
       }
       groups.sort((a,b)=>a.top-b.top);
       const beatCenter=offsetInRibbon(beat)+beat.offsetHeight*.5;
       for(const [row,group] of groups.entries()){
         const lineHeight=Math.max(...group.elements.map(el=>el.offsetHeight));
         const property=`--gj-line-${row}-y`;
         // One inherited translation per natural line, not one inline style
         // mutation per word. Rebind only when fonts or layout change.
         for(const el of group.elements)write(el,'--gj-word-y',`var(${property},0px)`);
         lines.push({beat,property,beatIndex,relativeY:group.top+lineHeight*.5-beatCenter});
       }
       const marks=Array.from(beat.querySelectorAll<HTMLElement>('[data-macro-stagger]'));
       marks.forEach((el,i)=>stagger.push({el,beatIndex,row:i,rows:marks.length}));
       if(marks.length){
         const origin=offsetInRibbon(beat)+beat.offsetHeight*.5;
         stackCenters.set(beatIndex,marks.map(el=>offsetInRibbon(el)+el.offsetHeight*.5-origin));
       }
       const top=-beat.offsetHeight*.5;halfHeights.push(-top);
       if(beatIndex===actionIndex&&pressIndex>=0){
         // The press and calls to action occupy a single final composition.
         // At the last scroll pixel their centers are 28% / 73% of the panel.
         cursor=centers[pressIndex]+viewportHeight*.45;
       }else if(beatIndex>0){
         // Start the next line entering just as the preceding one reaches
         // the top quarter, preserving white space without a motionless gap.
         const narrative=beatIndex<pressIndex;
         cursor+=narrative?clamp(viewportHeight*.50+previousTop-top,viewportHeight*.42,viewportHeight*.62):clamp(viewportHeight*.60+previousTop-top,viewportHeight*.47,viewportHeight*.73);
       }
       centers.push(cursor);
       previousTop=top;
     }
     totalTravel=Math.max(1,pressIndex>=0&&actionIndex>=0?centers[pressIndex]+viewportHeight*.22:cursor);
     paintedProgress=-1;copyPainted=-1;
   }
   function updateBeats(progress:number) {
     if(!ribbon||!centers.length)return;
     const position=progress*totalTravel;
     const smooth=(v:number)=>{const q=clamp(v);return q*q*(3-2*q);};
     const reveal=(center:number,row:number,count:number,actions=false)=>{
       const end=actions?(row===0?.85:.73):count===2?(row===0?.66:.50):(.69-row*.135);
       return smooth((end+(actions?.22:.32)-center)/(actions?.22:.32));
     };
     // A natural row travels in as one line; the first line enters first,
     // later lines follow. The same mirrored curve is used above 25%.
     const lineFlight=viewportHeight*.22;
     for(const [i,beat] of beats.entries()){
       const rawCenter=viewportHeight*.5+centers[i]-position;
       // Park fully clipped beats beyond their actual content, including all
       // possible line/stack flight. Their visible trajectories are unchanged.
       const outside=halfHeights[i]*2+lineFlight+24;
       const center=clamp(rawCenter,-outside,viewportHeight+outside);
       const relative=center/viewportHeight;
       const isPress=i===pressIndex,isActions=i===actionIndex,isFinal=isPress||isActions;
       const stack=stackCenters.get(i);
       let stackOffset=0;
       if(stack?.length){
         let last=stack[0];
         for(let j=1;j<stack.length;j++)last+=(stack[j]-stack[j-1])*reveal(relative,j,stack.length,isActions);
         stackOffset=(stack[0]+last)*.5;
       }
       setData(beat,'active',relative>.12&&relative<.9?'true':'false');
       write(beat,'--gj-beat-shift',String(center-viewportHeight*.5-stackOffset)+'px');
       for(const {beat:lineBeat,property,beatIndex,relativeY} of lines){
         if(beatIndex!==i)continue;
         const y=(center+relativeY)/viewportHeight;
         const entering=smooth((y-.75)/.25);
         const leaving=smooth((.25-y)/.25);
         const shift=(entering-leaving)*lineFlight;
         write(lineBeat,property,String(shift)+'px');
       }
       for(const {el,beatIndex,row,rows} of stagger){
         if(beatIndex!==i)continue;
         const arrive=reveal(relative,row,rows,isActions);
         const markY=center+(stack?.[row]??0)-stackOffset;
         // The press intentionally stays in the top half while the CTAs
         // assemble below. The final screen leaves together with native scroll.
         const leaving=isFinal?0:smooth((.25-markY/viewportHeight)/.25);
         write(el,'--gj-stagger-y',String((1-arrive)*viewportHeight*(isActions?.65:1.15)-leaving*lineFlight)+'px');
       }
     }
   }
   function onFocus(event:FocusEvent){
     if(!ribbon||motion.matches||track!.dataset.fallback==='true')return;
     const target=event.target;
     if(!(target instanceof HTMLElement)||!ribbon.contains(target))return;
     const beat=target.closest<HTMLElement>('[data-macro-beat]');
     const i=beat?beats.indexOf(beat):-1;
     if(i<0||centers[i]===undefined)return;
     const focusY=viewportHeight*.5;
     const progress=i===pressIndex||i===actionIndex?1:clamp((centers[i]+viewportHeight*.5-focusY)/totalTravel);
     window.scrollTo({top:start+distance*progress,behavior:'instant'});
     updateBeats(progress);
   }
   function paint(){
     raf=0;
     if(disposed||motion.matches||!visible)return;
     // Safari can expose a new native scroll offset before dispatching the
     // corresponding scroll event. Sample just before the shared draw rather
     // than waiting for that event; the camera and text use exactly one value.
     // No prediction, easing, layout read or extra redraw at an unchanged offset.
     const nativeY=window.scrollY;
     if(nativeY!==sampledY){syncScroll(nativeY);lastNativeMotion=performance.now();}
     if(paintedProgress!==desiredProgress||paintedRotationProgress!==desiredRotationProgress){
       viewRef.current?.setProgress(desiredProgress,desiredRotationProgress);
       paintedProgress=desiredProgress;paintedRotationProgress=desiredRotationProgress;
     }
     // Play quietly completes the right-hand composition, independently
     // of the immediately responsive model and native page movement.
     const t=clamp((performance.now()-playStart)/playDuration);
     const copyProgress=exploring?playFrom+(1-playFrom)*(t*t*(3-2*t)):desiredProgress;
     if(copyPainted!==copyProgress){updateBeats(copyProgress);copyPainted=copyProgress;window.__gjScrollCheck?.mark('text',copyProgress);}
     if((exploring&&t<1)||touching||performance.now()-lastNativeMotion<nativeIdleMs)schedule();
   }
   function schedule(){if(!raf)raf=requestAnimationFrame(paint);}
   exploreChangeRef.current=(active)=>{
     exploring=active;
     if(active){
       playFrom=clamp(copyPainted<0?desiredProgress:copyPainted);
       playStart=performance.now();
       // The selected action advances just to the last native-scroll frame,
       // not past the sticky section. Return to scroll stays on that frame.
       window.scrollTo({top:Math.ceil(start+distance),behavior:'smooth'});
     }
     copyPainted=-1;schedule();
   };
   function measure(force=false){
     if(disposed||!track||!pin)return;
     // Stable svh measurement, no layout reads on scroll. Re-measure only
     // when the layout actually changes (orientation or record intro reveal).
     start=0;
     for(let el:HTMLElement|null=track;el;el=el.offsetParent as HTMLElement|null) start+=el.offsetTop;
     distance=Math.max(1,track.offsetHeight-pin.offsetHeight);
     window.__gjScrollCheck?.geometry(start,distance);

     const header=document.querySelector<HTMLElement>('.gj-header-bar');
     if(header&&header.offsetHeight)headerHeight=header.offsetHeight+12;
     // Safari's address bar can dispatch resize events during a slow swipe
     // without changing any svh geometry. Don't remeasure every text line.
     const nextKey=[start,distance,pin.offsetWidth,pin.offsetHeight,ribbon?.offsetWidth??0,ribbon?.offsetHeight??0,headerHeight].join(':');
     if(force||nextKey!==measurementKey){measurementKey=nextKey;measureWords();}
     syncScroll(window.scrollY,true);
     if(visible)schedule();
   }
   function syncScroll(nativeY:number,force=false){
     if(!force&&nativeY===sampledY)return;
     sampledY=nativeY;
     if(disposed||motion.matches||track!.dataset.fallback==='true'){
       delete document.documentElement.dataset.gjBambooHeader;
       document.documentElement.style.removeProperty('--gj-bamboo-header-y');
       document.documentElement.style.removeProperty('--gj-bamboo-header-opacity');
       return;
     }
     const localScroll=Math.max(0,nativeY-start);
     const titleLabel=clamp(localScroll/Math.max(1,headerHeight));
     write(track!,'--gj-eyebrow-y',String(-Math.min(localScroll,headerHeight+40))+'px');
     write(track!,'--gj-eyebrow-opacity',String(1-titleLabel));
     const root=document.documentElement;
     // The café now comes first. Let the desktop header leave *before* the
     // macro begins; on compact screens it is already hidden by native scroll.
     // Never reset it to zero at the boundary and flash the logo back in.
     if(nativeY>=start-headerHeight&&nativeY<=start+distance+2){
       setData(root,'gjBambooHeader','true');
       const out=window.innerWidth<1050?headerHeight:clamp(nativeY-start+headerHeight,0,headerHeight);
       const y=String(-out)+'px',opacity=String(1-out/headerHeight);
       if(root.style.getPropertyValue('--gj-bamboo-header-y')!==y)root.style.setProperty('--gj-bamboo-header-y',y);
       if(root.style.getPropertyValue('--gj-bamboo-header-opacity')!==opacity)root.style.setProperty('--gj-bamboo-header-opacity',opacity);
     }else{
       delete root.dataset.gjBambooHeader;
       root.style.removeProperty('--gj-bamboo-header-y');
       root.style.removeProperty('--gj-bamboo-header-opacity');
     }
     if(!visible)return;
     const progress=clamp(localScroll/distance);
     write(track!,"--gj-macro-progress",String(progress));
     // Only the macro can bleed through the editorial copy. Restore the
     // original isolated left viewport before the whole-object reveal.
     setData(track!,'macroWide',String(progress<.30));
     const glass=1-clamp((progress-.12)/.16);
     write(track!,"--gj-macro-glass",String(glass*glass*(3-2*glass)));
     desiredProgress=progress;progressRef.current=progress;
     desiredRotationProgress=bambooRotationProgress(progress,bambooEntryProgress(nativeY,start,viewportHeight));
     rotationProgressRef.current=desiredRotationProgress;

   }
   function onScroll(){
     const nativeY=window.scrollY;
     if(nativeY!==sampledY){syncScroll(nativeY);lastNativeMotion=performance.now();}
     if(visible)schedule();
   }
   // Passive observation only; native touch and momentum remain untouched.
   function onNativeTouch(event:TouchEvent){
     touching=visible&&event.touches.length>0;
     if(visible){lastNativeMotion=performance.now();schedule();}
   }
   const observer=new IntersectionObserver(entries=>{
     visible=entries.some(e=>e.isIntersecting);
     viewRef.current?.setVisible(visible);
     if(!visible)touching=false;
     if(visible){paintedProgress=-1;measure();schedule();}
   },{rootMargin:'100% 0px 100% 0px'});
   observer.observe(track);
   const resize=new ResizeObserver(()=>measure());resize.observe(track);resize.observe(pin);if(ribbon)resize.observe(ribbon);const previous=track.closest("section")?.previousElementSibling;if(previous)resize.observe(previous);
   track.addEventListener('focusin',onFocus);
   const motionChanged=()=>{if(motion.matches){setFailed(true);delete document.documentElement.dataset.gjBambooHeader;document.documentElement.style.removeProperty('--gj-bamboo-header-y');
       document.documentElement.style.removeProperty('--gj-bamboo-header-opacity');}else{measure();schedule();}};
   window.addEventListener('scroll',onScroll,{passive:true});
   window.addEventListener('touchstart',onNativeTouch,{passive:true});
   window.addEventListener('touchend',onNativeTouch,{passive:true});
   window.addEventListener('touchcancel',onNativeTouch,{passive:true});
   const onResize=()=>measure(),onOrientation=()=>measure(true);
   window.addEventListener('resize',onResize,{passive:true});
   window.addEventListener('orientationchange',onOrientation);
   motion.addEventListener('change',motionChanged);
   document.fonts?.ready.then(()=>measure(true)).catch(()=>{});
   measure();
   return()=>{
     disposed=true;removeScrollCheck();exploreChangeRef.current=null;observer.disconnect();resize.disconnect();if(raf)cancelAnimationFrame(raf);
     delete document.documentElement.dataset.gjBambooHeader;
     document.documentElement.style.removeProperty('--gj-bamboo-header-y');
       document.documentElement.style.removeProperty('--gj-bamboo-header-opacity');
     track.removeEventListener('focusin',onFocus);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onResize);window.removeEventListener('orientationchange',onOrientation);window.removeEventListener('touchstart',onNativeTouch);window.removeEventListener('touchend',onNativeTouch);window.removeEventListener('touchcancel',onNativeTouch);motion.removeEventListener('change',motionChanged);
   };
 // The stable refs are intentionally scoped to this component's mount.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 return (
   <div ref={trackRef} className="gj-macro-track gj-hybrid-track" data-macro-wide="true" data-fallback={failed?'true':undefined}>
     <div ref={pinRef} className="gj-macro-pin">
       <div className="gj-macro-art">
         <picture><source media="(max-width:768px)" srcSet="/images/bamboo-roof/first-phone-arc-soft.webp"/><source media="(max-width:1100px)" srcSet="/images/bamboo-roof/first-tablet-arc-soft.webp"/><img className="gj-macro-first gj-hybrid-loading" src="/images/bamboo-roof/first-desktop-arc-soft.webp" alt={alt} width={1440} height={1068} loading="eager" fetchPriority="low" decoding="async" draggable={false}/></picture>
         <img className="gj-macro-whole" src={ROOT+'/whole-black.webp'} alt={alt} width={W} height={H} loading="lazy" fetchPriority="low" draggable={false}/>
         {mountModel&&<BambooHybridView apiRef={viewRef} progressRef={progressRef} rotationProgressRef={rotationProgressRef} onExploreChange={exploreChangeRef} onFailure={()=>setFailed(true)}/>}
       </div>
       <div className="gj-macro-unified-glass" aria-hidden="true"/>
     </div>
     <div className="gj-macro-copy">{children}</div>
   </div>
 );
}
