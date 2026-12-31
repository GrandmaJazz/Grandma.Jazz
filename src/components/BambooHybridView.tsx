'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { useSiteLanguage } from '../../shared/site/useSiteLanguage';
import { bambooControlCopy } from '../../shared/site/homeLocale';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {bambooPlayProjection,bambooPlayFrost} from '../lib/bambooPlayProjection';

const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));

// The original photographic scene, from texture discovery to the real joint.
// Each key is a fraction of native scroll, not elapsed playback time.
const KEYS=[
 // horizontal distance, target height, camera elevation, rotation, target X/Z
 // Discover the photographed end grain on the lid from above, then descend
 // around the rim, past the brand and into the same original join.
 [0,.90,3.04,1.00,1.24,.07,.24],
 [.075,1.36,3.00,1.44,1.02,.04,.14],
 [.15,2.45,2.54,2.04,.79,.015,.06],
 [.23,4.05,1.30,2.15,.60,0,.02],
 [.33,9.30,.55,2.10,.34,0,0],
 [.43,9.78,.55,1.85,.16,0,0],
 [.57,9.78,.55,2.55,.075,0,0],
 [.76,9.42,.34,1.80,.005,0,0],
 [1,9.12,.12,1.25,-.12,0,0]
] as const;
function curve(p:number,j:1|2|3|4|5|6){
 for(let i=0;i<KEYS.length-1;i++){
  const a=KEYS[i],b=KEYS[i+1];if(p>b[0])continue;
  const h=b[0]-a[0],u=clamp((p-a[0])/h);
  function slope(k:number){
   if(k===0)return j===4?(KEYS[1][j]-KEYS[0][j])/(KEYS[1][0]-KEYS[0][0]):0;
   if(k===KEYS.length-1)return 0;
   const prev=KEYS[k-1],mid=KEYS[k],next=KEYS[k+1];
   const d0=(mid[j]-prev[j])/(mid[0]-prev[0]),d1=(next[j]-mid[j])/(next[0]-mid[0]);
   return d0*d1>0?2*d0*d1/(d0+d1):0;
  }
  return (2*u**3-3*u**2+1)*a[j]+(u**3-2*u*u+u)*h*slope(i)+(-2*u**3+3*u*u)*b[j]+(u**3-u*u)*h*slope(i+1);
 }
 return KEYS[KEYS.length-1][j];
}
const smooth=(v:number)=>{const q=clamp(v);return q*q*(3-2*q)};
// A flick is allowed to carry through several complete revolutions, but
// its exact resting angle is always an equivalent forward-facing engraving.
// Cubic deceleration matches the release velocity, never reverses a flick.
const TAU=Math.PI*2;
function coastPlan(angle:number,velocity:number,front:number){
 const speed=Math.abs(velocity);
 let end=front+Math.round((angle-front)/TAU)*TAU;
 if(speed>=3){
  const direction=Math.sign(velocity);
  const travel=clamp(speed*.84,TAU*.38,TAU*3.1);
  const predicted=angle+direction*travel;
  end=front+Math.round((predicted-front)/TAU)*TAU;
  if((end-angle)*direction<.15)end+=direction*TAU;
  if(speed>=10&&Math.abs(end-angle)<TAU*.95)end+=direction*TAU;
 }
 const arc=end-angle;
 const duration=speed>=3?clamp(3*Math.abs(arc)/speed,.8,3.4):clamp(.42+Math.abs(arc)*.12,.42,.85);
 return {end,duration:duration*1000,turns:arc/TAU};
}
export type HybridApi={setProgress:(p:number,rotationProgress?:number)=>void;setVisible:(visible:boolean)=>void};
export default function BambooHybridView({apiRef,progressRef,rotationProgressRef,onExploreChange,onFailure}:{apiRef:MutableRefObject<HybridApi|null>;progressRef:MutableRefObject<number>;rotationProgressRef:MutableRefObject<number>;onExploreChange:MutableRefObject<((active:boolean)=>void)|null>;onFailure:()=>void}){

  const controlCopy=bambooControlCopy[useSiteLanguage().language];
  const mount=useRef<HTMLDivElement>(null);
  const controlsRef=useRef<{toggle:()=>void;reset:()=>void;explore:()=>void}|null>(null);
  const [ready,setReady]=useState(false),[unsupported,setUnsupported]=useState(false);
  const [isOpen,setIsOpen]=useState(false),[dragging,setDragging]=useState(false);
  const [canExplore,setCanExplore]=useState(false),[exploring,setExploring]=useState(false);
  useEffect(()=>{
    const host=mount.current;
    if(!host||window.matchMedia('(prefers-reduced-motion: reduce)').matches){onFailure();return;}
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}
    catch{setUnsupported(true);onFailure();return;}
    const storyPixelRatio=Math.min(window.devicePixelRatio||1,1.7);
    renderer.setPixelRatio(storyPixelRatio);
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    const canvas=renderer.domElement;
    canvas.tabIndex=-1;canvas.setAttribute('aria-hidden','true');canvas.style.touchAction='pan-y';
    host.appendChild(canvas);
    // Rendering and hit testing are separate: the real model may fill the
    // entire viewport, while only the original left column claims gestures.
    const playGlass=document.createElement('div');playGlass.className='gj-hybrid-play-glass';playGlass.setAttribute('aria-hidden','true');host.appendChild(playGlass);
    const surface=document.createElement('div');surface.className='gj-hybrid-input';surface.tabIndex=-1;surface.setAttribute('aria-label',controlCopy.aria);surface.setAttribute('role','application');host.appendChild(surface);
    const scene=new THREE.Scene();
    scene.background=null;
    const camera=new THREE.PerspectiveCamera(35,1,.1,40);
    const controls=new OrbitControls(camera,surface);
    controls.enabled=false;surface.style.touchAction='pan-y';
    controls.enablePan=false;
    controls.enableDamping=true;
    controls.dampingFactor=.085;
    controls.rotateSpeed=.55;
    controls.zoomSpeed=.65;
    controls.minPolarAngle=.05;
    controls.maxPolarAngle=Math.PI-.05;
    controls.minDistance=3.4;controls.maxDistance=14;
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
    new GLTFLoader().load('/models/bamboo-photographic-etched.glb',gltf=>{
      if(disposed){disposeModel(gltf.scene);return;}
      model=gltf.scene;model.scale.setScalar(.5);
      base=model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName('Bamboo Body'))??null;
      lid=model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName('Bamboo Cap'))??null;
      if(!base||!lid){disposeModel(model);model=null;setUnsupported(true);onFailure();return;}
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
      scene.add(model);setProgress(progressRef.current,rotationProgressRef.current);
    },undefined,()=>{if(!disposed){setUnsupported(true);onFailure();}});

    let disposed=false,raf=0,last=0,open=0,target=0,resized=false;
    let progress=progressRef.current,rotationProgress=rotationProgressRef.current,manual=false,visible=true,available=false;
    // Only resize/entry changes these layout dimensions, not each scroll frame.
    let storyViewport={leftWidth:1,leftHeight:1,wide:1,high:1};
    let storyProjectionKey='',storyPoseKey='',bufferKey='',croppedStory=false;
    type DrawFrame={key:string;cropped:boolean;wide:number;high:number;viewWidth:number;viewHeight:number;viewTop:number;cssWidth:number;cssHeight:number;cssTop:number;pixelWidth:number;pixelHeight:number};
    function makeFrame(view:typeof storyViewport,crop:boolean):DrawFrame{
      const {wide,high,leftWidth,leftHeight}=view;
      const fullW=Math.floor(wide*storyPixelRatio),fullH=Math.floor(high*storyPixelRatio);
      // Three rounds its GL viewport while the drawing buffer floors. Preserve
      // that original one-pixel projection distinction on fractional DPR sizes.
      const viewportW=Math.round(wide*storyPixelRatio),viewportH=Math.round(high*storyPixelRatio);
      // The measured full holder occupies only the left column after macro.
      // Keep a generous eight CSS-pixel safety margin and most of the black
      // overhang margin; crop only known transparent space, not the model.
      // Align the crop tile to a 10-CSS-pixel grid (17 framebuffer pixels
      // at the original 1.7 DPR). This avoids fractional compositor scaling
      // at the transition on the common high-density phone widths.
      const cropWidth=Math.ceil((leftWidth+8)/10)*10;
      const cropTop=Math.floor(Math.max(0,high-leftHeight)*.75/10)*10;
      const pixelWidth=crop?Math.min(fullW,Math.round(cropWidth*storyPixelRatio)):fullW;
      const pixelTop=crop?Math.min(fullH-1,Math.round(cropTop*storyPixelRatio)):0;
      const pixelHeight=fullH-pixelTop;
      // Logical view offsets use the exact ratio of full physical pixels,
      // so the narrower framebuffer is a tile of the *same* virtual camera.
      return {key:[wide,high,pixelWidth,pixelHeight,pixelTop,crop].join(':'),cropped:crop,wide,high,viewWidth:crop?wide*pixelWidth/viewportW:wide,viewHeight:crop?high*pixelHeight/viewportH:high,viewTop:crop?high*(viewportH-pixelHeight)/viewportH:0,cssWidth:wide*pixelWidth/fullW,cssHeight:high*pixelHeight/fullH,cssTop:high*pixelTop/fullH,pixelWidth,pixelHeight};
    }
    let fullFrame=makeFrame(storyViewport,false),compactFrame=makeFrame(storyViewport,true);
    function useDrawFrame(frame:DrawFrame){
      if(bufferKey===frame.key)return;
      bufferKey=frame.key;
      if(frame.cropped){
        // Retain the identical pixels-per-CSS-pixel density; allocate a
        // smaller physical surface once at the phase boundary, not per frame.
        renderer.setDrawingBufferSize(frame.pixelWidth/storyPixelRatio+1e-6,frame.pixelHeight/storyPixelRatio+1e-6,storyPixelRatio);
        canvas.style.position='absolute';canvas.style.left='0px';canvas.style.top=(100*frame.cssTop/frame.high)+'%';
        canvas.style.width=(100*frame.cssWidth/frame.wide)+'%';canvas.style.height=(100*frame.cssHeight/frame.high)+'%';
      }else{
        renderer.setSize(frame.wide,frame.high,false);
        for(const name of ['position','left','top','width','height'])canvas.style.removeProperty(name);
      }
      host!.dataset.storyFramebuffer=frame.cropped?'compact':'full';
    }
    function getStoryFrame(){
      // Hysteresis avoids repeatedly reallocating if the visitor reverses
      // around the seam. Macro frost and manual Play always keep full canvas.
      croppedStory=storyViewport.wide<768&&storyViewport.high>=storyViewport.wide*1.25&&(croppedStory?progress>.33:progress>=.38);
      return croppedStory?compactFrame:fullFrame;
    }
    let spinGrab:{id:number;x:number;y:number;time:number;velocity:number;moved:boolean}|null=null;
    let coast:{angle:number;end:number;start:number;duration:number;front:number}|null=null;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    function applyOpen(storyTurn?:number){
      if(!lid)return;
      lid.position.y=closedY+open*2.16;
      // Twist only after the photographed collar has physically cleared its sleeve.
      // Free play keeps the familiar physical pull. The circular sleeve
      // permits the cinematic cap to turn until the exact flush closure.
      const turn=storyTurn??Math.max(0,(open-.37)/.63)*.10;
      lid.rotation.y=closedTurn+turn;
      host!.dataset.lidTurn=turn.toFixed(5);
    }
    function setOpen(value:number,immediate=false){
      target=clamp(value);
      if(immediate||reduced.matches){open=target;applyOpen();}
      setIsOpen(target>.07);invalidate();
    }
    function applyStory(){
      if(!model||manual)return;
      // Pull back from genuinely microscopic surface detail; then keep
      // the whole object comfortably framed while its seam comes together.
      const {leftWidth,leftHeight,wide,high}=storyViewport;
      const aspect=Math.max(.1,leftWidth/leftHeight);
      // The cover already turns during the approach, but the camera and
      // collar stay exactly on their first native-scroll key. Don't calculate
      // that static pose afresh on every micro step of the early body spin.
      const frame=getStoryFrame();useDrawFrame(frame);
      const poseKey=[progress,leftWidth,leftHeight,wide,high,frame.key].join(':');
      const poseChanged=storyPoseKey!==poseKey;
      if(poseChanged){
        storyPoseKey=poseKey;
        const phase=smooth(progress/.23);
        const projectKey=[leftWidth,leftHeight,wide,high,phase,frame.key].join(':');
        // Projection changes only during the macro framing transition;
        // after .23 the matrix is constant, even though camera pose moves.
        if(storyProjectionKey!==projectKey){
          storyProjectionKey=projectKey;
          if(wide>leftWidth+1){
            const drift=wide>=768?(wide-leftWidth)*.46*(1-phase):0;
            const upper=Math.max(0,high-leftHeight);
            camera.zoom=leftHeight/high;
            const lift=(wide<768?18:0)*(1-phase);
            camera.setViewOffset(wide,high,(wide-leftWidth)/2-drift,-upper*.5+lift+frame.viewTop,frame.viewWidth,frame.viewHeight);
          }else{camera.zoom=1;camera.clearViewOffset();camera.aspect=wide/high;camera.updateProjectionMatrix();}
        }
        const fit=Math.max(1,.28/aspect);
        const d=curve(progress,1)*(1+(fit-1)*smooth(progress/.39));
        const y=curve(progress,2),e=curve(progress,3);
        camera.position.set(.075*d,y+e,.997*d);
        controls.target.set(curve(progress,5),y,curve(progress,6));
        camera.lookAt(controls.target);
      }
      model.rotation.y=curve(rotationProgress,4);
      host!.dataset.storyTurn=model.rotation.y.toFixed(5);
      host!.dataset.rotationProgress=rotationProgress.toFixed(5);
      if(!poseChanged)return;
      // Match motion to finger travel precisely. The lid is fully clear
      // at first and moves directly with scroll through the fit interval.
      const travel=clamp((progress-.39)/.40);
      const seated=travel<.10?travel*travel/(.20*.95):(travel-.05)/.95;
      open=target=1-clamp(seated);
      // One measured half turn from the first scroll pixel to contact.
      // Keep the engraving out of alignment for as long as a visible gap
      // exists, so the final millimetre brings the two lines together.
      const capPhase=clamp(progress/.79);
      applyOpen(Math.PI*(1-capPhase)**1.05);
      host!.dataset.progress=progress.toFixed(4);
      host!.dataset.lid=open.toFixed(4);
      // Feather only the deliberate extreme macro edges, not the silhouette.
      const feather=(4*(1-smooth(progress/.36))).toFixed(2)+'%';
      if(host!.style.getPropertyValue('--gj-macro-feather')!==feather)host!.style.setProperty('--gj-macro-feather',feather);
    }
    function facingAngle(){
      return Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z);
    }
    function stopCoast(){
      coast=null;host!.dataset.spinState='idle';
    }
    function updateSpinDebug(){
      if(!model)return;
      host!.dataset.spinAngle=model.rotation.y.toFixed(5);
      host!.dataset.spinError=Math.atan2(Math.sin(model.rotation.y-facingAngle()),Math.cos(model.rotation.y-facingAngle())).toFixed(5);
    }
    function startCoast(velocity:number){
      if(!manual||!model)return;
      const front=facingAngle(),angle=model.rotation.y;
      const plan=coastPlan(angle,clamp(velocity,-30,30),front);
      host!.dataset.spinTurns=plan.turns.toFixed(3);
      if(Math.abs(plan.end-angle)<.0001||reduced.matches){model.rotation.y=front;stopCoast();updateSpinDebug();invalidate();return;}
      coast={angle,end:plan.end,start:performance.now(),duration:plan.duration,front};
      host!.dataset.spinState='coasting';invalidate();
    }
    function moveSpin(e:PointerEvent){
      if(!spinGrab||!model)return;
      const dx=e.clientX-spinGrab.x,dy=e.clientY-spinGrab.y;
      const elapsed=clamp((e.timeStamp-spinGrab.time)/1000,.008,.1);
      const delta=dx*TAU/Math.max(180,Math.min(surface.clientWidth,380));
      spinGrab.velocity=.42*spinGrab.velocity+.58*delta/elapsed;
      spinGrab.moved=spinGrab.moved||Math.abs(dx)+Math.abs(dy)>1.5;
      spinGrab.x=e.clientX;spinGrab.y=e.clientY;spinGrab.time=e.timeStamp;
      // Turn the object itself around its own axis. Up/down changes the
      // viewpoint, so users can still look into either end.
      model.rotation.y+=delta;
      if(Math.abs(dy)>0){
        const pos=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
        pos.phi=clamp(pos.phi-dy*Math.PI/Math.max(280,surface.clientHeight),.05,Math.PI-.05);
        camera.position.copy(new THREE.Vector3().setFromSpherical(pos).add(controls.target));
        camera.lookAt(controls.target);
      }
      updateSpinDebug();invalidate();
    }
    function setMode(value:boolean){
      manual=value;controls.enabled=value;
      surface.style.touchAction=value?'none':'pan-y';
      surface.tabIndex=value?0:-1;
      host!.dataset.exploring=String(value);
      setExploring(value);setDragging(false);
      onExploreChange.current?.(value);
      if(value){storyPoseKey='';storyProjectionKey='';resize();controls.update();setIsOpen(open>.07);startCoast(0);}
      else{grab=null;spinGrab=null;stopCoast();customPinch=null;touches.clear();resize();applyStory();}
      invalidate();
    }
    function setProgress(p:number,bodyProgress=p){
      progress=clamp(p);rotationProgress=clamp(bodyProgress);
      const next=progress>=.80;
      if(next!==available){available=next;setCanExplore(next);}
      if(!next&&manual)setMode(false);
      if(!manual){
        applyStory();
        // The parent calls this in its single scroll-animation frame. Drawing
        // now removes the extra queued RAF that lagged native Safari scrolling.
        if(raf){cancelAnimationFrame(raf);raf=0;}
        renderFrame();
      }
    }
    const keyVector=new THREE.Vector3(),rimVector=new THREE.Vector3(),fillVector=new THREE.Vector3();
    function renderFrame(){
      if(disposed||!visible||!model)return;
      const probe=window.__gjScrollCheck;const submitted=probe?performance.now():0;
      const q=camera.quaternion;
      key.position.copy(keyVector.set(-4.5,5,5).applyQuaternion(q));
      rim.position.copy(rimVector.set(3,3,-4).applyQuaternion(q));
      fill.position.copy(fillVector.set(4,-1,3).applyQuaternion(q));
      renderer.render(scene,camera);
      probe?.mark('model',progress,performance.now()-submitted);
      if(!resized){resized=true;setReady(true);}
    }
    function tick(now:number){
      raf=0;if(disposed||!visible)return;
      const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;
      const moving=manual&&Math.abs(target-open)>.0007;
      if(moving){open+=(target-open)*(1-Math.exp(-15*dt));if(Math.abs(target-open)<.001)open=target;applyOpen();}
      if(manual&&coast&&model){
        const t=clamp((now-coast.start)/coast.duration);
        model.rotation.y=coast.angle+(coast.end-coast.angle)*(1-(1-t)**3);
        if(t>=1){model.rotation.y=coast.front;stopCoast();}
        updateSpinDebug();
      }
      if(manual){
        controls.update();
        const radius=camera.position.distanceTo(controls.target);
        // Frost is quiet at the original framing, stronger on close inspection.
        const strength=bambooPlayFrost(radius);
        host!.style.setProperty('--gj-play-frost',strength.toFixed(3));
        host!.dataset.playRadius=radius.toFixed(4);
        host!.dataset.playLid=open.toFixed(4);
      }
      renderFrame();
      if(moving||coast)invalidate();
    }
    function invalidate(){if(!raf&&!disposed&&visible)raf=requestAnimationFrame(tick);}
    apiRef.current={setProgress,setVisible:value=>{visible=value;if(value)invalidate();}};
    controls.addEventListener('change',invalidate);
    const resize=()=>{
      const art=host!.parentElement!,pin=art.parentElement!;
      // Derive the full visual viewport from the real layout. Preserve the
      // narrow interactive framing with an off-axis camera, not a CSS crop.
      if(manual){
        const artRect=art.getBoundingClientRect(),pinRect=pin.getBoundingClientRect();
        const top=Math.max(0,artRect.top-pinRect.top);
        const bottom=Math.max(0,pinRect.bottom-artRect.bottom);
        host!.style.setProperty('--gj-play-top',top+'px');
        host!.style.setProperty('--gj-play-bottom',bottom+'px');
        host!.style.setProperty('--gj-play-left-width',art.clientWidth+'px');
      }
      const width=Math.max(1,host!.clientWidth),height=Math.max(1,host!.clientHeight);
      const leftWidth=Math.min(width,art.clientWidth);
      storyViewport={leftWidth,leftHeight:Math.max(1,art.clientHeight),wide:width,high:height};
      fullFrame=makeFrame(storyViewport,false);compactFrame=makeFrame(storyViewport,true);
      if(manual){
        croppedStory=false;useDrawFrame(fullFrame);
        const artRect=art.getBoundingClientRect(),hostRect=host!.getBoundingClientRect();
        const reserve=parseFloat(getComputedStyle(host!).getPropertyValue('--gj-play-control-reserve'))||0;
        const leftHeight=Math.max(1,art.clientHeight-reserve);
        const offsetX=artRect.left-hostRect.left,offsetY=artRect.top-hostRect.top;
        host!.style.setProperty('--gj-play-view-height',leftHeight+'px');
        const projection=bambooPlayProjection(width,height,leftWidth,leftHeight,offsetX,offsetY);
        camera.zoom=projection.zoom;
        camera.setViewOffset(width,height,projection.x,projection.y,width,height);
      }
      if(!manual){if(model)applyStory();else useDrawFrame(fullFrame);}invalidate();
    };
    const observer=new ResizeObserver(resize);observer.observe(host);resize();
    const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
    let grab:{id:number;startY:number;initial:number;startX:number;startTime:number;moved:boolean}|null=null;
    const touches=new Map<number,THREE.Vector2>();
    let customPinch:{distance:number;radius:number}|null=null;
    function onDown(e:PointerEvent){
      if(!manual)return;
      if(e.pointerType==='touch'){
        touches.set(e.pointerId,new THREE.Vector2(e.clientX,e.clientY));
        if((grab||spinGrab)&&touches.size===2){
          const pts=[...touches.values()];
          customPinch={distance:Math.max(1,pts[0].distanceTo(pts[1])),radius:camera.position.distanceTo(controls.target)};
          grab=null;spinGrab=null;stopCoast();setDragging(false);controls.enabled=false;
          surface.setPointerCapture(e.pointerId);return;
        }
      }
      if(grab||spinGrab||customPinch||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
      const rect=canvas.getBoundingClientRect();
      pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));
      scene.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);
      // Compare all parts so an occluded lid cannot catch a body drag.
      if(!base||!lid)return;
      const hits=ray.intersectObjects([base,lid],true);
      let hit:THREE.Object3D|null=hits[0]?.object??null;
      while(hit&&hit!==base&&hit!==lid)hit=hit.parent;
      stopCoast();
      controls.enabled=false;
      if(hit===lid)grab={id:e.pointerId,startY:e.clientY,startX:e.clientX,startTime:e.timeStamp,initial:open,moved:false};
      else{spinGrab={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,velocity:0,moved:false};host!.dataset.spinState='dragging';}
      surface.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    function onMove(e:PointerEvent){
      if(!manual)return;
      if(touches.has(e.pointerId))touches.get(e.pointerId)!.set(e.clientX,e.clientY);
      if(customPinch&&touches.size>=2){
        const pts=[...touches.values()];
        const radius=clamp(customPinch.radius*customPinch.distance/Math.max(1,pts[0].distanceTo(pts[1])),controls.minDistance,controls.maxDistance);
        camera.position.copy(camera.position.clone().sub(controls.target).setLength(radius).add(controls.target));
        controls.update();invalidate();return;
      }
      if(spinGrab?.id===e.pointerId){moveSpin(e);return;}
      if(grab?.id!==e.pointerId)return;
      const dy=grab.startY-e.clientY,dx=e.clientX-grab.startX;
      // A sideways flick on the cap spins the whole holder; a deliberate
      // vertical pull operates the lid. This avoids a dead spot on the cap.
      if(!grab.moved&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.35){
        spinGrab={id:grab.id,x:grab.startX,y:grab.startY,time:grab.startTime,velocity:0,moved:false};
        grab=null;host!.dataset.spinState='dragging';moveSpin(e);return;
      }
      if(Math.abs(dy)>7||Math.abs(dx)>10)grab.moved=true;
      if(grab.moved)setOpen(grab.initial+dy/Math.max(112,surface.clientHeight*.26),true);
    }
    function onEnd(e:PointerEvent){
      if(!manual)return;
      touches.delete(e.pointerId);
      if(customPinch){
        if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
        if(!touches.size){customPinch=null;controls.enabled=true;startCoast(0);invalidate();}
        return;
      }
      if(spinGrab?.id===e.pointerId){
        const v=e.type==='pointercancel'||e.timeStamp-spinGrab.time>115?0:spinGrab.velocity;
        spinGrab=null;controls.enabled=true;setDragging(false);
        if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
        startCoast(v);return;
      }
      if(grab?.id!==e.pointerId)return;
      if(e.type!=='pointercancel'&&!grab.moved)setOpen(target>.5?0:1);
      else if(target<.045)setOpen(0);
      else if(target>.955)setOpen(1);
      grab=null;controls.enabled=true;setDragging(false);
      if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
      startCoast(0);invalidate();
    }
    function onKey(e:KeyboardEvent){
      if(!manual)return;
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
    function lost(e:Event){e.preventDefault();setUnsupported(true);onFailure();}
    function wheel(e:WheelEvent){if(!e.ctrlKey)e.stopImmediatePropagation();}
    surface.addEventListener('wheel',wheel,true);
    surface.addEventListener('pointerdown',onDown,true);
    surface.addEventListener('pointermove',onMove,true);
    surface.addEventListener('pointerup',onEnd,true);
    surface.addEventListener('pointercancel',onEnd,true);
    surface.addEventListener('keydown',onKey);
    canvas.addEventListener('webglcontextlost',lost);
    controlsRef.current={
      toggle:()=>setOpen(target>.5?0:1),
      reset:()=>{stopCoast();setOpen(0);resetPosition();if(model)model.rotation.y=facingAngle();updateSpinDebug();invalidate();},
      explore:()=>{if(available)setMode(!manual);}
    };
    invalidate();
    return()=>{
      disposed=true;if(raf)cancelAnimationFrame(raf);
      observer.disconnect();controlsRef.current=null;apiRef.current=null;
      controls.removeEventListener('change',invalidate);controls.dispose();
      surface.removeEventListener('pointerdown',onDown,true);surface.removeEventListener('pointermove',onMove,true);
      surface.removeEventListener('pointerup',onEnd,true);surface.removeEventListener('pointercancel',onEnd,true);
      surface.removeEventListener('keydown',onKey);canvas.removeEventListener('webglcontextlost',lost);surface.removeEventListener('wheel',wheel,true);
      if(model)disposeModel(model);renderer.dispose();
      if(host.contains(canvas))host.removeChild(canvas);if(host.contains(surface))host.removeChild(surface);if(host.contains(playGlass))host.removeChild(playGlass);
    };
  },[]);
  useEffect(()=>{mount.current?.querySelector(".gj-hybrid-input")?.setAttribute("aria-label",controlCopy.aria);},[controlCopy,ready]);
  return <>
    <div className="gj-hybrid-host" data-ready={ready?'true':undefined} data-exploring={exploring?'true':'false'} data-dragging={dragging?'true':'false'} ref={mount}/>
    {ready&&!unsupported&&canExplore&&<div className="gj-hybrid-actions">
      {exploring&&<><span className="gj-hybrid-hint">{controlCopy.hint}</span><button type="button" className="gj-hybrid-small" onClick={()=>controlsRef.current?.toggle()}>{isOpen?controlCopy.close:controlCopy.open}</button><button type="button" className="gj-hybrid-small" onClick={()=>controlsRef.current?.reset()}>{controlCopy.reset}</button></>}
      <button type="button" className="gj-hybrid-explore" aria-pressed={exploring} onClick={()=>controlsRef.current?.explore()}>{exploring?controlCopy.back:controlCopy.play}</button>
    </div>}
  </>;
}
