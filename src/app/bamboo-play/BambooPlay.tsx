'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './bamboo-play.css';

const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));

/** Deliberately a geometry/gesture prototype. The texture is sampled from
 * the actual photographed bamboo render; replace the proxy with the
 * separately exported photographic Blender GLB when it is available. */
function profile(points:number[][],wood:THREE.MeshStandardMaterial){
  const geometry=new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),112);
  const pos=geometry.attributes.position,uv=geometry.attributes.uv;
  const color=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),r=Math.hypot(pos.getX(i),pos.getZ(i));
    uv.setY(i,clamp((y+2)/4));
    const shade=r<.365&&y<1.88&&y>-1.90 ? .66 : r<.455&&y>1.03&&y<1.5 ? .82 : 1;
    color[i*3]=shade;color[i*3+1]=shade;color[i*3+2]=shade;
  }
  uv.needsUpdate=true;
  geometry.setAttribute('color',new THREE.BufferAttribute(color,3));
  return new THREE.Mesh(geometry,wood);
}

function makeTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=2048;
  const ctx=canvas.getContext('2d')!;
  const cap=document.createElement('canvas');cap.width=512;cap.height=512;
  const capCtx=cap.getContext('2d')!;
  const map=new THREE.CanvasTexture(canvas),capMap=new THREE.CanvasTexture(cap);
  for(const t of [map,capMap]){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;}
  function paint(source?:HTMLImageElement){
    ctx.fillStyle='#998060';ctx.fillRect(0,0,1024,2048);
    capCtx.fillStyle='#9d8565';capCtx.fillRect(0,0,512,512);
    if(source){
      // The opaque central grain of the original close-up, mirrored
      // at tile boundaries to keep the cylinder's seam unobtrusive.
      ctx.save();ctx.filter='brightness(1.22) contrast(.91)';
      for(let i=0;i<4;i++){
        ctx.save();ctx.translate(i*256+(i%2?256:0),0);
        if(i%2)ctx.scale(-1,1);
        ctx.drawImage(source,28,35,348,640,0,0,256,2048);
        ctx.restore();
      }
      ctx.restore();
      capCtx.drawImage(source,36,60,350,350,0,0,512,512);
    }
    // Proxy engraving, on the single continuous body/lid UV map.
    ctx.save();
    ctx.strokeStyle='rgba(42,29,17,.86)';ctx.lineWidth=6;
    if(typeof ctx.roundRect==='function'){ctx.beginPath();ctx.roundRect(445,410,134,890,20);ctx.stroke();}
    else ctx.strokeRect(445,410,134,890);
    ctx.fillStyle='rgba(40,28,17,.89)';
    ctx.translate(512,855);ctx.rotate(Math.PI/2);
    ctx.font='47px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('Grandma',0,-27);ctx.fillText('Jazz',0,30);
    ctx.restore();map.needsUpdate=true;capMap.needsUpdate=true;
  }
  paint();
  return {map,capMap,paint};
}

export default function BambooPlay(){
  const mount=useRef<HTMLDivElement>(null);
  const controlsRef=useRef<{toggle:()=>void;reset:()=>void}|null>(null);
  const [ready,setReady]=useState(false),[unsupported,setUnsupported]=useState(false);
  const [isOpen,setIsOpen]=useState(false),[dragging,setDragging]=useState(false);
  useEffect(()=>{
    const host=mount.current;
    if(!host)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
    catch{setUnsupported(true);return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
    renderer.setClearColor(0x181818);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    const canvas=renderer.domElement;
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label','Interactive bamboo holder. Drag to orbit, pull the lid upward, pinch to zoom. Arrow keys rotate; space opens or closes.');
    host.appendChild(canvas);
    const scene=new THREE.Scene();
    scene.background=new THREE.Color('#181818');
    const camera=new THREE.PerspectiveCamera(35,1,.1,40);
    const controls=new OrbitControls(camera,canvas);
    controls.enablePan=false;
    controls.enableDamping=true;
    controls.dampingFactor=.085;
    controls.rotateSpeed=.55;
    controls.zoomSpeed=.65;
    controls.minPolarAngle=.05;
    controls.maxPolarAngle=Math.PI-.05;
    controls.minDistance=4.8;controls.maxDistance=14;
    controls.target.set(0,.32,0);
    const resetPosition=(distance=8.8)=>{
      camera.position.set(.28*distance,2.0,.95*distance);
      controls.target.set(0,.32,0);
      controls.update();
    };
    resetPosition();
    scene.add(new THREE.HemisphereLight(0xece1cf,0x554534,1.4));
    const key=new THREE.DirectionalLight(0xffead0,2.30);key.position.set(-4.5,5,5);scene.add(key);
    const rim=new THREE.DirectionalLight(0xf5e9d5,.62);rim.position.set(3,3,-4);scene.add(rim);
    const fill=new THREE.DirectionalLight(0xe4c9ad,.23);fill.position.set(4,-1,3);scene.add(fill);
    const {map,capMap,paint}=makeTexture();
    const wood=new THREE.MeshStandardMaterial({map,roughness:.77,metalness:0,vertexColors:true});
    const endWood=new THREE.MeshStandardMaterial({map:capMap,roughness:.86,metalness:0});
    const holder=new THREE.Group();
    // The logo faces the initial camera. The body and lid share a UV
    // coordinate system, so the cut line joins correctly when closed.
    holder.rotation.y=Math.PI;
    const base=profile([
      [0,-2],[.45,-2],[.485,-1.977],[.500,-1.93],
      [.505,-1.10],[.495,-.1],[.493,.98],[.49,1.05],
      [.415,1.05],[.414,1.42],[.398,1.455],[.350,1.455],
      [.336,1.42],[.336,-1.76],[0,-1.76]
    ],wood);
    const lid=profile([
      [.426,1.05],[.49,1.05],[.493,1.09],[.495,1.93],
      [.483,1.97],[.455,1.995],[0,2.0],[0,1.84],
      [.426,1.84],[.426,1.05]
    ],wood);
    const lidGroup=new THREE.Group();lidGroup.add(lid);
    const cap=new THREE.Mesh(new THREE.CircleGeometry(.45,88),endWood);
    cap.rotation.x=-Math.PI/2;cap.position.y=2.002;lidGroup.add(cap);
    const bottom=new THREE.Mesh(new THREE.CircleGeometry(.447,88),endWood);
    bottom.rotation.x=Math.PI/2;bottom.position.y=-2.002;holder.add(bottom);
    holder.add(base,lidGroup);scene.add(holder);

    let disposed=false,raf=0,last=0,open=0,target=0,resized=false;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    function applyOpen(){
      lidGroup.position.y=open*1.08;
      lidGroup.rotation.y=open*.14;
    }
    function setOpen(value:number,immediate=false){
      target=clamp(value);
      if(immediate||reduced.matches){open=target;applyOpen();}
      setIsOpen(target>.07);invalidate();
    }
    function tick(now:number){
      raf=0;if(disposed)return;
      const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;
      const moving=Math.abs(target-open)>.0007;
      if(moving){open+=(target-open)*(1-Math.exp(-15*dt));if(Math.abs(target-open)<.001)open=target;applyOpen();}
      controls.update();
      renderer.render(scene,camera);
      if(moving)invalidate();
      if(!resized){resized=true;setReady(true);}
    }
    function invalidate(){if(!raf&&!disposed)raf=requestAnimationFrame(tick);}
    controls.addEventListener('change',invalidate);
    const resize=()=>{
      const width=Math.max(1,host!.clientWidth),height=Math.max(1,host!.clientHeight);
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();invalidate();
    };
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    const image=new Image();image.onload=()=>{
      if(disposed)return;paint(image);invalidate();
    };image.src='/images/bamboo-v22/first.webp';

    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
    let grab:{id:number;startY:number;initial:number;startX:number;moved:boolean}|null=null;
    function onDown(e:PointerEvent){
      if(grab||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
      const rect=canvas.getBoundingClientRect();
      pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));
      scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);
      // Compare all parts so an occluded lid cannot catch a body drag.
      const hits=ray.intersectObjects([base,lid,cap,bottom],false);
      if(hits[0]?.object!==lid&&hits[0]?.object!==cap)return;
      controls.enabled=false;
      grab={id:e.pointerId,startY:e.clientY,startX:e.clientX,initial:open,moved:false};
      canvas.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    function onMove(e:PointerEvent){
      if(grab?.id!==e.pointerId)return;
      const dy=grab.startY-e.clientY;
      if(Math.abs(dy)>7||Math.abs(grab.startX-e.clientX)>7)grab.moved=true;
      if(grab.moved)setOpen(grab.initial+dy/Math.max(112,host!.clientHeight*.26),true);
    }
    function onEnd(e:PointerEvent){
      if(grab?.id!==e.pointerId)return;
      if(e.type!=='pointercancel'&&!grab.moved)setOpen(target>.5?0:1);
      else if(target<.045)setOpen(0);
      else if(target>.955)setOpen(1);
      grab=null;controls.enabled=true;setDragging(false);
      if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
      invalidate();
    }
    function onKey(e:KeyboardEvent){
      if(e.key===' '||e.key==='Enter'){e.preventDefault();setOpen(target>.5?0:1);return;}
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;
      e.preventDefault();
      const offset=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(offset);
      if(e.key==='ArrowLeft')s.theta-=.15;
      if(e.key==='ArrowRight')s.theta+=.15;
      if(e.key==='ArrowUp')s.phi=clamp(s.phi-.12,.06,Math.PI-.06);
      if(e.key==='ArrowDown')s.phi=clamp(s.phi+.12,.06,Math.PI-.06);
      if(e.key==='+')s.radius=Math.max(controls.minDistance,s.radius-.6);
      if(e.key==='-')s.radius=Math.min(controls.maxDistance,s.radius+.6);
      camera.position.copy(new THREE.Vector3().setFromSpherical(s).add(controls.target));controls.update();invalidate();
    }
    function lost(e:Event){e.preventDefault();setUnsupported(true);}
    canvas.addEventListener('pointerdown',onDown,true);
    canvas.addEventListener('pointermove',onMove,true);
    canvas.addEventListener('pointerup',onEnd,true);
    canvas.addEventListener('pointercancel',onEnd,true);
    canvas.addEventListener('keydown',onKey);
    canvas.addEventListener('webglcontextlost',lost);
    controlsRef.current={
      toggle:()=>setOpen(target>.5?0:1),
      reset:()=>{setOpen(0);resetPosition();invalidate();}
    };
    invalidate();
    return()=>{
      disposed=true;if(raf)cancelAnimationFrame(raf);
      observer.disconnect();controlsRef.current=null;
      image.onload=null;controls.removeEventListener('change',invalidate);controls.dispose();
      canvas.removeEventListener('pointerdown',onDown,true);canvas.removeEventListener('pointermove',onMove,true);
      canvas.removeEventListener('pointerup',onEnd,true);canvas.removeEventListener('pointercancel',onEnd,true);
      canvas.removeEventListener('keydown',onKey);canvas.removeEventListener('webglcontextlost',lost);
      for(const mesh of [base,lid,cap,bottom])mesh.geometry.dispose();
      wood.dispose();endWood.dispose();map.dispose();capMap.dispose();renderer.dispose();
      if(host.contains(canvas))host.removeChild(canvas);
    };
  },[]);
  return (
    <main className="bamboo-play">
      <header className="bamboo-play-top">
        <p>Grandma Jazz · interactive study</p>
        <h1>in your hands, <i>darling.</i></h1>
      </header>
      <div className="bamboo-play-stage">
        <div className={'bamboo-play-canvas'+(dragging?' bamboo-play-grabbing':'')} ref={mount}/>
        {(!ready||unsupported)&&<div className="bamboo-play-fallback">
          <img src="/images/bamboo-v23/whole.webp" alt="Grandma Jazz bamboo holder" />
          <p>{unsupported?'3D view is not available on this device.':'a little moment…'}</p>
        </div>}
      </div>
      <div className="bamboo-play-bottom">
        <p className="bamboo-play-hint">drag to turn · pinch to zoom · pull the lid</p>
        <div className="bamboo-play-actions">
          <button disabled={!ready||unsupported} type="button" aria-pressed={isOpen} onClick={()=>controlsRef.current?.toggle()}>{isOpen?'close it':'open it'}</button>
          <button disabled={!ready||unsupported} type="button" onClick={()=>controlsRef.current?.reset()}>reset view</button>
        </div>
        <p className="bamboo-play-note">motion prototype · final photographic model to follow</p>
      </div>
    </main>
  );
}
