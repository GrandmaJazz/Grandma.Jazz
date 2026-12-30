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
   let assetsReady=false,beatTravel=240,headerHeight=90;
   const beats=Array.from(track.querySelectorAll<HTMLElement>('[data-macro-beat]'));
   let wordLines=new Map<HTMLElement,Array<{el:HTMLElement;row:number;column:number}>>();
   function measureWords(){
     wordLines=new Map();
     for(const beat of beats){
       const entries:Array<{el:HTMLElement;row:number;column:number}>=[];
       let row=-1,lastTop=-10000,col=0;
       for(const el of beat.querySelectorAll<HTMLElement>('[data-macro-word]')){
         const top=el.offsetTop;
         if(Math.abs(top-lastTop)>8){row++;col=0;lastTop=top;}
         entries.push({el,row,column:col++});
       }
       wordLines.set(beat,entries);
     }
   }
   const staggers=Array.from(track.querySelectorAll<HTMLElement>('[data-macro-stagger]'));
   function updateBeats(progress:number, localScroll:number) {
     // A continuous spatial sequence: pull each section up and out, then
     // bring the next one up from below. No timers, snapping or interception.
     if(!beats.length)return;
     const n=beats.length;
     const step=clamp(progress);
     let stage=0;
     for(let i=1;i<n;i++){
       const boundary=i/n;
       const half=.056;
       const v=clamp((step-(boundary-half))/(2*half));
       stage+=v*v*(3-2*v);
     }
     beats.forEach((el,i)=>{
       const offset=i-stage;
       const opacity=clamp((.92-Math.abs(offset))/.58);
       const titleLift=i===0?Math.min(localScroll,headerHeight):0;
       el.style.setProperty('--gj-beat-shift',String(offset*beatTravel-titleLift)+'px');
       el.style.setProperty('--gj-beat-spacing',String(1.48+.24*clamp(offset)));
       el.style.setProperty('--gj-beat-opacity',String(opacity));
       el.dataset.active=opacity>.84?'true':'false';
       const words=wordLines.get(el)||[];
       const lastRow=words.at(-1)?.row||0;
       for(const {el:word,row,column} of words){
         // The copy converges on its exact typeset positions; reversing
         // the native scroll reverses the same continuously defined path.
         const entering=offset>=0;
         const wait=entering?row:lastRow-row;
         const q=clamp((.92-Math.abs(offset))/(.48+Math.min(.23,wait*.055+column*.022)));
         const e=q*q*(3-2*q);
         word.style.setProperty('--gj-word-opacity',String(e));
         word.style.setProperty('--gj-word-y',String((entering?1:-1)*(1-e)*(16+wait*8))+'px');
         word.style.setProperty('--gj-word-x',String((entering?1:-1)*(1-e)*Math.min(16,column*5))+'px');
       }
     });
     for(const el of staggers){
       const [kind,index]=el.dataset.macroStagger!.split('-');
       const i=Number(index);
       const onset=kind==='press'?(n-2)/n-.045+i*.043:(n-1)/n-.035+i*.067;
       const q=clamp((progress-onset)/.065), eased=q*q*(3-2*q);
       el.style.setProperty('--gj-stagger-opacity',String(eased));
       el.style.setProperty('--gj-stagger-y',String(42*(1-eased))+'px');
     }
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
     beatTravel=Math.min(250,Math.max(118,pin.offsetHeight*.25));
     measureWords();
     const header=document.querySelector<HTMLElement>('.gj-header-bar');
     if(header&&header.offsetHeight)headerHeight=header.offsetHeight+12;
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
     updateBeats(progress,localScroll);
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
   const resize=new ResizeObserver(measure);resize.observe(track);resize.observe(pin);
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
     window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',measure);window.removeEventListener('orientationchange',measure);motion.removeEventListener('change',motionChanged);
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
