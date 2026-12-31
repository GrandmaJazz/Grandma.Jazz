'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './bamboo-play.css';

const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));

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
    controls.target.set(0,.49,0);
    const resetPosition=(distance=9.65)=>{
      camera.position.set(.11*distance,2.65,.994*distance);
      controls.target.set(0,.49,0);
      controls.update();
    };
    resetPosition();
    scene.add(new THREE.HemisphereLight(0xece1cf,0x554534,.72));
    const key=new THREE.DirectionalLight(0xffead0,2.15);key.position.set(-4.5,5,5);scene.add(key);
    const rim=new THREE.DirectionalLight(0xf5e9d5,.52);rim.position.set(3,3,-4);scene.add(rim);
    const fill=new THREE.DirectionalLight(0xe4c9ad,.13);fill.position.set(4,-1,3);scene.add(fill);
    let model:THREE.Object3D|null=null,base:THREE.Object3D|null=null,lid:THREE.Object3D|null=null;
    let closedY=0,closedTurn=0;
    function disposeModel(root:THREE.Object3D){
      const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
      root.traverse(obj=>{
        if(!(obj instanceof THREE.Mesh))return;
        geometries.add(obj.geometry);
        for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
          materials.add(mat);
          for(const v of Object.values(mat))if(v instanceof THREE.Texture)textures.add(v);
        }
      });
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
    }
    // Actual baked photographic Blender geometry, oiled inside/out, and
    // independent lid/base meshes with their original engraving children.
    new GLTFLoader().load('/models/bamboo-photographic.glb',gltf=>{
      if(disposed){disposeModel(gltf.scene);return;}
      model=gltf.scene;model.scale.setScalar(.5);
      base=model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName('Bamboo Body'))??null;
      lid=model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName('Bamboo Cap'))??null;
      if(!base||!lid){disposeModel(model);model=null;setUnsupported(true);return;}
      closedY=lid.position.y;closedTurn=lid.rotation.y;
      const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      model.traverse(obj=>{
        if(!(obj instanceof THREE.Mesh))return;
        for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
          if(mat.map)mat.map.anisotropy=aniso;
          if(mat.normalMap)mat.normalMap.anisotropy=aniso;
          // The original thin engraved decals stay opaque where ink exists.
          if(mat.transparent){mat.depthWrite=false;mat.alphaTest=.025;obj.renderOrder=2;}
        }
      });
      scene.add(model);applyOpen();invalidate();
    },undefined,()=>{if(!disposed)setUnsupported(true);});

    let disposed=false,raf=0,last=0,open=0,target=0,resized=false;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    function applyOpen(){
      if(!lid)return;
      lid.position.y=closedY+open*2.16;
      // Twist only after the photographed collar has physically cleared its sleeve.
      lid.rotation.y=closedTurn+Math.max(0,(open-.37)/.63)*.10;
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
      if(!resized&&model){resized=true;setReady(true);}
    }
    function invalidate(){if(!raf&&!disposed)raf=requestAnimationFrame(tick);}
    controls.addEventListener('change',invalidate);
    const resize=()=>{
      const width=Math.max(1,host!.clientWidth),height=Math.max(1,host!.clientHeight);
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();invalidate();
    };
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
    let grab:{id:number;startY:number;initial:number;startX:number;moved:boolean}|null=null;
    const touches=new Map<number,THREE.Vector2>();
    let customPinch:{distance:number;radius:number}|null=null;
    function onDown(e:PointerEvent){
      if(e.pointerType==='touch'){
        touches.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
        if(grab&&touches.size===2){
          const pts=[...touches.values()];
          customPinch={distance:Math.max(1,pts[0].distanceTo(pts[1])),radius:camera.position.distanceTo(controls.target)};
          grab=null;setDragging(false);controls.enabled=false;
          canvas.setPointerCapture(e.pointerId);return;
        }
      }
      if(grab||customPinch||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
      const rect=canvas.getBoundingClientRect();
      pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));
      scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);
      // Compare all parts so an occluded lid cannot catch a body drag.
      if(!base||!lid)return;
      const hits=ray.intersectObjects([base,lid],true);
      let hit:THREE.Object3D|null=hits[0]?.object??null;
      while(hit&&hit!==base&&hit!==lid)hit=hit.parent;
      if(hit!==lid)return;
      controls.enabled=false;
      grab={id:e.pointerId,startY:e.clientY,startX:e.clientX,initial:open,moved:false};
      canvas.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    function onMove(e:PointerEvent){
      if(touches.has(e.pointerId))touches.get(e.pointerId)!.set(e.clientX,e.clientY);
      if(customPinch&&touches.size>=2){
        const pts=[...touches.values()];
        const radius=clamp(customPinch.radius*customPinch.distance/Math.max(1,pts[0].distanceTo(pts[1])),controls.minDistance,controls.maxDistance);
        camera.position.copy(camera.position.clone().sub(controls.target).setLength(radius).add(controls.target));
        controls.update();invalidate();return;
      }
      if(grab?.id!==e.pointerId)return;
      const dy=grab.startY-e.clientY;
      if(Math.abs(dy)>7||Math.abs(grab.startX-e.clientX)>7)grab.moved=true;
      if(grab.moved)setOpen(grab.initial+dy/Math.max(112,host!.clientHeight*.26),true);
    }
    function onEnd(e:PointerEvent){
      touches.delete(e.pointerId);
      if(customPinch){
        if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
        if(!touches.size){customPinch=null;controls.enabled=true;invalidate();}
        return;
      }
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
      controls.removeEventListener('change',invalidate);controls.dispose();
      canvas.removeEventListener('pointerdown',onDown,true);canvas.removeEventListener('pointermove',onMove,true);
      canvas.removeEventListener('pointerup',onEnd,true);canvas.removeEventListener('pointercancel',onEnd,true);
      canvas.removeEventListener('keydown',onKey);canvas.removeEventListener('webglcontextlost',lost);
      if(model)disposeModel(model);renderer.dispose();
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
        <p className="bamboo-play-note">photographic bamboo · interactive study</p>
      </div>
    </main>
  );
}
