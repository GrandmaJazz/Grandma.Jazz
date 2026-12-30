'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import './bamboo-macro.css';

const ROOT = '/images/bamboo-v23';
const W = 300, H = 960, COUNT = 204, PER_SHEET = 12, SHEETS = 17;
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

// Give the physical join its own generous part of the scroll distance,
// rather than spending that distance on dollying back to the full product.
const MARKS = [[0,0],[.33,70],[.49,99],[.83,155],[.98,203],[1,203]] as const;
function frameAt(progress: number) {
  for (let i=1; i<MARKS.length; i++) {
    const [x1,y1] = MARKS[i-1], [x2,y2] = MARKS[i];
    if (progress<=x2) return Math.round(y1+(y2-y1)*clamp((progress-x1)/(x2-x1)));
  }
  return COUNT-1;
}
type Decoded = HTMLImageElement | ImageBitmap;

export default function BambooMacroStage({ alt, children }: { alt: string, children: ReactNode }) {
 const trackRef=useRef<HTMLDivElement>(null), pinRef=useRef<HTMLDivElement>(null);
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const audioRef=useRef<AudioContext|null>(null);
 const enabledRef=useRef(false), armRef=useRef(false);
 const [sound,setSound]=useState(false);
 const [failed,setFailed]=useState(false);

 async function toggleSound() {
   if (enabledRef.current) { enabledRef.current=false;setSound(false);return; }
   try {
     const Ctor=window.AudioContext || (window as typeof window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
     if (!Ctor) return;
     if (!audioRef.current) audioRef.current=new Ctor();
     await audioRef.current.resume();
     enabledRef.current=audioRef.current.state==='running';setSound(enabledRef.current);
   } catch { enabledRef.current=false;setSound(false); }
 }

 function pop() {
   // Temporary dry, quiet wood-like sound design cue, not a recorded bamboo.
   // Only armed by intentional opt-in and a genuinely closed lid.
   const ctx=audioRef.current;
   if(!enabledRef.current || !ctx ||ctx.state!=='running') return;
   const length=Math.floor(ctx.sampleRate*.072), b=ctx.createBuffer(1,length,ctx.sampleRate), data=b.getChannelData(0);
   let seed=137;
   for(let i=0;i<length;i++){
     const t=i/ctx.sampleRate;
     seed=(seed*16807)%2147483647;
     const n=(seed/2147483647)*2-1;
     const attack=Math.min(1,t/.0016);
     data[i]=attack*(.24*Math.sin(2*Math.PI*(530*t-600*t*t))*Math.exp(-t*95)+.13*Math.sin(2*Math.PI*1190*t)*Math.exp(-t*125)+.10*n*Math.exp(-t*175));
   }
   const src=ctx.createBufferSource(), gain=ctx.createGain();src.buffer=b;gain.gain.value=.25;
   src.connect(gain);gain.connect(ctx.destination);src.start();src.onended=()=>{src.disconnect();gain.disconnect();};
 }

 useEffect(()=>{
   const track=trackRef.current,pin=pinRef.current,canvas=canvasRef.current;
   if (!track||!pin||!canvas) return;
   const ctx=canvas.getContext('2d',{alpha:true});
   if(!ctx){setFailed(true);return;}
   const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
   let disposed=false,started=false,visible=false,raf=0,start=0,distance=1,desired=0,drawn=-1,lastFrame=0,init=false;
   let assetsReady=false,headerHeight=90,viewportHeight=1,ribbonStart=0,ribbonTravel=1;
   const ribbon=track.querySelector<HTMLElement>('.gj-macro-ribbon');
   const beats=Array.from(track.querySelectorAll<HTMLElement>('[data-macro-beat]'));
   let words:Array<{el:HTMLElement;top:number;row:number;column:number}>=[];
   let stagger:Array<{el:HTMLElement;top:number}>=[];
   function offsetInRibbon(el:HTMLElement){
     let y=0;
     for(let node:HTMLElement|null=el;node&&node!==ribbon;node=node.offsetParent as HTMLElement|null)y+=node.offsetTop;
     return y;
   }
   function measureWords(){
     if(!ribbon||!beats.length)return;
     viewportHeight=pin!.offsetHeight;
     // Begin below the actual header, then bring the last pair of buttons
     // into the bright centre of the same continuous ribbon.
     ribbonStart=Math.max(headerHeight+17,viewportHeight*.17);
     const last=beats[beats.length-1];
     ribbonTravel=Math.max(1,ribbonStart+offsetInRibbon(last)+last.offsetHeight*.5-viewportHeight*.52);
     words=[];
     for(const beat of beats){
       let row=-1,lastTop=-10000,col=0;
       for(const el of beat.querySelectorAll<HTMLElement>('[data-macro-word]')){
         const top=offsetInRibbon(el);
         if(Math.abs(top-lastTop)>8){row++;col=0;lastTop=top;}
         words.push({el,top:top+el.offsetHeight*.5,row,column:col++});
       }
     }
     stagger=Array.from(ribbon.querySelectorAll<HTMLElement>('[data-macro-stagger]')).map(el=>({el,top:offsetInRibbon(el)+el.offsetHeight*.5}));
   }
   function updateBeats(progress:number) {
     if(!ribbon)return;
     // There are no discrete stages or paragraph fades. Each section
     // follows the others in document order at a continuous scroll speed.
     const y=ribbonStart-ribbonTravel*progress;
     ribbon.style.setProperty('--gj-ribbon-y',String(y)+'px');
     const smooth=(v:number)=>{const q=clamp(v);return q*q*(3-2*q);};
     for(const {el,top,row,column} of words){
       const at=(y+top)/viewportHeight;
       // Spread the words slightly near the ends of the readable window.
       // The stationary gradient provides the main fade, not each block.
       const drift=smooth((Math.abs(at-.5)-.19)/.34);
       const sign=at>=.5?1:-1;
       el.style.setProperty('--gj-word-opacity',String(1-.18*drift));
       el.style.setProperty('--gj-word-y',String(sign*drift*(5+Math.min(12,row*3)))+'px');
       el.style.setProperty('--gj-word-x',String(drift*Math.min(9,column*3))+'px');
     }
     for(const {el,top} of stagger){
       const at=(y+top)/viewportHeight;
       const q=smooth((.98-at)/.22);
       el.style.setProperty('--gj-stagger-opacity',String(q));
       el.style.setProperty('--gj-stagger-y',String(26*(1-q))+'px');
     }
   }
   function onFocus(event:FocusEvent){
     if(!ribbon||motion.matches||track!.dataset.fallback==='true')return;
     const target=event.target;
     if(!(target instanceof HTMLElement)||!ribbon.contains(target))return;
     const rect=target.getBoundingClientRect();
     if(rect.top>viewportHeight*.14&&rect.bottom<viewportHeight*.87)return;
     const y=offsetInRibbon(target)+target.offsetHeight*.5;
     window.scrollTo({top:start+distance*clamp((ribbonStart+y-viewportHeight*.52)/ribbonTravel),behavior:'instant'});
   }
   const decoded=new Map<number,Decoded>(), loading=new Map<number,Promise<Decoded>>(), blobs=new Map<number,Promise<Blob>>();
   const controller=new AbortController();
   function blob(i:number){
     let p=blobs.get(i);
     if(!p){p=fetch(ROOT+'/sheet-'+String(i).padStart(2,'0')+'.webp',{signal:controller.signal,cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('bamboo sheet');return r.blob();});blobs.set(i,p);}
     return p;
   }
   function decode(i:number):Promise<Decoded>{
     const cached=decoded.get(i);if(cached)return Promise.resolve(cached);
     const inflight=loading.get(i);if(inflight)return inflight;
     const task=blob(i).then(async b=>{
       let im:Decoded|undefined;
       if(typeof createImageBitmap==='function') try{im=await createImageBitmap(b);}catch{}
       if(!im){const url=URL.createObjectURL(b);try{const image=new Image();image.src=url;await image.decode();im=image;}finally{URL.revokeObjectURL(url);}}
       if(disposed){if('close'in im)im.close();throw Error('disposed');}
       decoded.set(i,im);return im;
     }).finally(()=>loading.delete(i));
     loading.set(i,task);return task;
   }
   function trim() {
     const sheet=Math.floor(desired/PER_SHEET);
     for(const [i,img] of decoded) if(Math.abs(i-sheet)>1){if('close'in img)img.close();decoded.delete(i);}
   }
   function warm(sheet:number){
     for(const i of [sheet-1,sheet+1]) if(i>=0&&i<SHEETS) void decode(i).then(trim).catch(()=>{});
   }
   function draw(frame:number){
     const sheet=Math.floor(frame/PER_SHEET),within=frame%PER_SHEET;
     const img=decoded.get(sheet);
     if(!img) return false;
     ctx!.clearRect(0,0,W,H);
     ctx!.drawImage(img,(within%4)*W,Math.floor(within/4)*H,W,H,0,0,W,H);
     drawn=frame;
     canvas!.dataset.frame=String(frame);
     if(!init){init=true;canvas!.dataset.ready='true';if(canvas!.parentElement)canvas!.parentElement.dataset.ready='true';}
     return true;
   }
   function paint(){
     raf=0;
     if(disposed||motion.matches||!visible)return;
     const frame=desired;
     if(frame===drawn)return;
     const sheet=Math.floor(frame/PER_SHEET);
     if(draw(frame)){warm(sheet);trim();return;}
     // Don't allow a late decode to draw an out-of-date frame after reversal.
     void decode(sheet).then(()=>{if(disposed)return;if(Math.floor(desired/PER_SHEET)===sheet){draw(desired);warm(sheet);}trim();}).catch(()=>{if(!disposed&&!controller.signal.aborted&&!init)setFailed(true);});
   }
   function schedule(){if(!raf)raf=requestAnimationFrame(paint);}
   function measure(){
     if(disposed||!track||!pin)return;
     // Stable svh measurement, no layout reads on scroll. Re-measure only
     // when the layout actually changes (orientation or record intro reveal).
     start=0;
     for(let el:HTMLElement|null=track;el;el=el.offsetParent as HTMLElement|null) start+=el.offsetTop;
     distance=Math.max(1,track.offsetHeight-pin.offsetHeight);

     const header=document.querySelector<HTMLElement>('.gj-header-bar');
     if(header&&header.offsetHeight)headerHeight=header.offsetHeight+12;
     measureWords();
     onScroll();
   }
   function onScroll(){
     if(disposed||motion.matches||track!.dataset.fallback==='true'){
       delete document.documentElement.dataset.gjBambooHeader;
       document.documentElement.style.removeProperty('--gj-bamboo-header-y');
       return;
     }
     const localScroll=Math.max(0,window.scrollY-start);
     const root=document.documentElement;
     if(window.scrollY<=start+distance){
       root.dataset.gjBambooHeader='true';
       root.style.setProperty('--gj-bamboo-header-y',String(-Math.min(localScroll,headerHeight))+'px');
     }else{
       delete root.dataset.gjBambooHeader;
       root.style.removeProperty('--gj-bamboo-header-y');
     }
     if(!visible)return;
     const progress=clamp(localScroll/distance);
     const frame=frameAt(progress);
     track!.style.setProperty("--gj-macro-progress",String(progress));
     updateBeats(progress);
     desired=frame;
     // A real release: once fully aligned, sound when the collar clears
     // on the reverse scroll; never chatter at the same boundary.
     if(frame>=154)armRef.current=true;
     if(armRef.current&&lastFrame>126&&frame<=126&&frame<lastFrame){armRef.current=false;pop();}
     lastFrame=frame;
     if(frame!==drawn)schedule();
   }
   async function preload(){
     // One short first asset, then compressed sprites in bounded batches.
     // Decoded memory stays at <= three adjacent sheets (about 56 MB).
     if(started||motion.matches)return;
     started=true;
     try{await decode(Math.floor(desired/PER_SHEET));if(!disposed){assetsReady=true;draw(desired);warm(Math.floor(desired/PER_SHEET));schedule();}}
     catch{if(!disposed)setFailed(true);return;}
     for(let i=0;i<SHEETS&&!disposed;i+=3) await Promise.allSettled(Array.from({length:Math.min(3,SHEETS-i)},(_,j)=>blob(i+j)));
   }
   const observer=new IntersectionObserver(entries=>{
     visible=entries.some(e=>e.isIntersecting);
     if(visible){measure();void preload();if(assetsReady)schedule();}
   },{rootMargin:'120% 0px 120% 0px'});
   observer.observe(track);
   const resize=new ResizeObserver(measure);resize.observe(track);resize.observe(pin);if(ribbon)resize.observe(ribbon);
   track.addEventListener('focusin',onFocus);
   const motionChanged=()=>{if(motion.matches){delete document.documentElement.dataset.gjBambooHeader;document.documentElement.style.removeProperty('--gj-bamboo-header-y');canvas.removeAttribute('data-ready');canvas.parentElement?.removeAttribute('data-ready');armRef.current=false;}else{init=false;drawn=-1;measure();void preload();schedule();}};
   window.addEventListener('scroll',onScroll,{passive:true});
   window.addEventListener('resize',measure,{passive:true});
   window.addEventListener('orientationchange',measure);
   motion.addEventListener('change',motionChanged);
   document.fonts?.ready.then(measure).catch(()=>{});
   measure();
   return()=>{
     disposed=true;controller.abort();observer.disconnect();resize.disconnect();if(raf)cancelAnimationFrame(raf);
     delete document.documentElement.dataset.gjBambooHeader;
     document.documentElement.style.removeProperty('--gj-bamboo-header-y');
     track.removeEventListener('focusin',onFocus);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',measure);window.removeEventListener('orientationchange',measure);motion.removeEventListener('change',motionChanged);
     for(const im of decoded.values())if('close'in im)im.close();
     decoded.clear();blobs.clear();loading.clear();
     if(audioRef.current){void audioRef.current.close().catch(()=>{});audioRef.current=null;}
     enabledRef.current=false;armRef.current=false;
   };
 // The stable refs are intentionally scoped to this component's mount.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);

 return (
   <div ref={trackRef} className="gj-macro-track" data-fallback={failed?'true':undefined}>
     <div ref={pinRef} className="gj-macro-pin">
       <div className="gj-macro-art">
         <img className="gj-macro-first" src={ROOT+'/first.webp'} alt={alt} width={W} height={H} fetchPriority="high" draggable={false}/>
         <img className="gj-macro-whole" src={ROOT+'/whole.webp'} alt={alt} width={W} height={H} draggable={false}/>
         <canvas ref={canvasRef} width={W} height={H} className="gj-macro-canvas" aria-hidden="true"/>
       </div>
       <button type="button" className="gj-macro-sound" aria-pressed={sound} onClick={toggleSound} aria-label={sound?'Mute bamboo release sound':'Enable bamboo release sound'}>sound {sound?'on':'off'}</button>
     </div>
     <div className="gj-macro-copy">{children}</div>
   </div>
 );
}
