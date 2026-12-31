const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const view=readFileSync('src/components/BambooHybridView.tsx','utf8');
const stage=readFileSync('src/components/BambooMacroStage.tsx','utf8');
test('native scroll updates render the photographic scene in the parent frame, not a second queued frame',()=>{
 const update=view.slice(view.indexOf('function setProgress('),view.indexOf('const keyVector='));
 assert.match(update,/applyStory\(\);[\s\S]*renderFrame\(\);/);
 assert.match(update,/cancelAnimationFrame\(raf\)/);
 assert.doesNotMatch(update,/invalidate\(/);
 const story=view.slice(view.indexOf('function applyStory('),view.indexOf('function facingAngle('));
 assert.match(story,/storyViewport/);
 assert.doesNotMatch(story,/clientWidth|clientHeight|invalidate\(/);
});
test('scroll styles compare exact prior values before invalidating WebKit style or data attributes',()=>{
 assert.match(stage,/if\(values\.get\(name\)===value\)return;/);
 assert.match(stage,/if\(el\.dataset\[key\]!==value\)el\.dataset\[key\]=value/);
 assert.match(stage,/write\(track!,"--gj-macro-glass"/);
 assert.match(stage,/write\(el,'--gj-word-y',`var\(\$\{property\},0px\)`/);
 assert.match(stage,/write\(lineBeat,property,String\(shift\)\+'px'\)/);
});
test('stable viewport geometry does not cause redundant buffer or text-layout invalidation',()=>{
 assert.match(view,/if\(width!==bufferWidth\|\|height!==bufferHeight\|\|pixelRatio!==bufferPixelRatio\)\{renderer\.setDrawingBufferSize/);
 assert.match(view,/if\(storyProjectionKey!==projectKey\)/);
 assert.match(stage,/if\(force\|\|nextKey!==measurementKey\)\{measurementKey=nextKey;measureWords\(\);/);
 assert.match(stage,/const outside=halfHeights\[i\]\*2\+lineFlight\+24/);
 assert.match(stage,/const center=clamp\(rawCenter,-outside,viewportHeight\+outside\)/);
});

test('natural text lines share one style mutation and do not force individual GPU compositing layers',()=>{
 const css=readFileSync('src/components/bamboo-macro.css','utf8');
 const update=stage.slice(stage.indexOf('function updateBeats('),stage.indexOf('function onFocus('));
 assert.doesNotMatch(update,/write\(el,'--gj-word-y'/);
 assert.match(update,/write\(lineBeat,property,String\(shift\)\+'px'\)/);
 assert.match(css,/\[data-macro-word\]\{[^}]*transform:translateY\(var\(--gj-word-y,0px\)\)/);
 assert.doesNotMatch(css,/\[data-macro-word\]\{[^}]*transform:translate3d/);
});

test('optional scroll diagnostic is query-gated, local-only and measures model/text together',()=>{
 const check=readFileSync('src/lib/bambooScrollCheck.ts','utf8');
 assert.match(check,/get\('scrollcheck'\)!=='1'\)return/);
 assert.doesNotMatch(check,/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB)\b/);
 assert.match(check,/visualViewport\?\.addEventListener\('resize'/);
 assert.match(check,/visualViewport\?\.addEventListener\('scroll'/);
 assert.match(stage,/__gjScrollCheck\?\.mark\('text',copyProgress\)/);
 assert.match(view,/probe\?\.mark\('model',progress,/);
});

test('mobile cinema uses a stable bounded pixel budget while Play and desktop retain full resolution',()=>{
 assert.match(view,/!manual&&width<=768&&fullPixelRatio>1.4\?Math\.min\(fullPixelRatio,Math\.max\(1.25,Math\.sqrt\(850000\/\(width\*height\)\)\)\):fullPixelRatio/);
 const story=view.slice(view.indexOf('function applyStory('),view.indexOf('function facingAngle('));
 assert.doesNotMatch(story,/setDrawingBufferSize|setPixelRatio|setSize\(/);
});

test('native scroll sampling reads freshest offset before the shared frame and idles without redraw',()=>{
 const paint=stage.slice(stage.indexOf('function paint()'),stage.indexOf('function schedule()'));
 assert.match(paint,/const nativeY=window\.scrollY;\s*if\(nativeY!==sampledY\)\{syncScroll\(nativeY\)/);
 assert.ok(paint.indexOf('syncScroll(nativeY)')<paint.indexOf('viewRef.current?.setProgress'));
 assert.match(paint,/if\(paintedProgress!==desiredProgress\|\|paintedRotationProgress!==desiredRotationProgress\)/);
 assert.match(paint,/performance\.now\(\)-lastNativeMotion<nativeIdleMs/);
 assert.match(stage,/const nativeIdleMs=220/);
 assert.match(stage,/addEventListener\('touchstart',onNativeTouch,\{passive:true\}\)/);
 assert.match(stage,/removeEventListener\('touchstart',onNativeTouch\)/);
 assert.doesNotMatch(paint,/getBoundingClientRect|offsetHeight|clientWidth|preventDefault/);
});
