const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript'),fs=require('node:fs'),vm=require('node:vm');
const out={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/albumRailTurn.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports:out});

function fixture(){
 let clock=0,id=0,frame=null;
 const swiper={destroyed:false,activeIndex:3,translate:-300,slidesGrid:[0,100,200,300,400,500],allowTouchMove:true,touchEventsData:{isTouched:false,startTranslate:0},setTransition(){},setTranslate(x){this.translate=x},slideTo(index){this.activeIndex=index;this.translate=-this.slidesGrid[index];}};
 const turns=out.createAlbumRailTurn(fn=>{frame=fn;return ++id},()=>{},()=>clock);
 return {swiper,turns,at(t){clock=t;const fn=frame;fn?.(t);},stale:()=>frame};
}
test('first direct gesture during a rail turn restores native input synchronously',()=>{
 for(const [ms,index] of [[100,3],[420,4]]){
  const f=fixture();assert.equal(f.turns.start(f.swiper,4,600),true);
  f.at(ms);const stale=f.stale();assert.equal(f.swiper.allowTouchMove,false);
  f.turns.settle();
  assert.equal(f.turns.active(),false);assert.equal(f.swiper.allowTouchMove,true);
  assert.equal(f.swiper.activeIndex,index);assert.equal(f.swiper.touchEventsData.isTouched,false);
  stale(600);assert.equal(f.swiper.allowTouchMove,true,'old frame cannot steal the new gesture');
  assert.equal(f.swiper.activeIndex,index);
 }
});
test('rail completion and invalid target do not strand input locks',()=>{
 const f=fixture();assert.equal(f.turns.start(f.swiper,99,600),false);
 assert.equal(f.turns.start(f.swiper,4,600),true);f.at(600);
 assert.equal(f.swiper.activeIndex,4);assert.equal(f.swiper.allowTouchMove,true);
 assert.equal(f.turns.active(),false);
 assert.equal(f.turns.start(f.swiper,3,600),true);f.at(1200);
 assert.equal(f.swiper.activeIndex,3);assert.equal(f.swiper.allowTouchMove,true);
});
test('picker preserves native tap events, deduplicates swiper tap/native click and does not swallow pointerdown',()=>{
 const picker=fs.readFileSync('src/components/CDCardCarousel.tsx','utf8');
 assert.match(picker,/onPointerDownCapture=\{event => \{\s*if \(event.isPrimary && event.button === 0\) railTurn.current\?\.settle\(\);/);
 assert.match(picker,/touchStartPreventDefault=\{false\}/);
 assert.match(picker,/onTap=\{\(swiper\)/);
 assert.match(picker,/if \(selectionLock.current \|\| animationStage !== 'idle'\) return;[\s\S]*?selectionLock.current = true;/);
 assert.match(picker,/allowClick !== false/);
});
test('touch startup never renders the hidden WebGL player before the first choice',()=>{
 const home=fs.readFileSync('src/app/page.tsx','utf8');
 assert.match(home,/if \(window.matchMedia\('\(pointer: coarse\)'\).matches \|\| navigator.maxTouchPoints > 0\) return;[\s\S]*?setTimeout\(\(\) => setPrepareFlight\(true\), 500\)/);
 assert.match(home,/setPrepareFlight\(!reduce\)/);
});
