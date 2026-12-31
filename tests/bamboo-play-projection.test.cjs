const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const ex={};
vm.runInNewContext(ts.transpileModule(readFileSync('src/lib/bambooPlayProjection.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:ex});
test('Play projection keeps its left-framing scale and centre while extending across and below the old panel',()=>{
 for(const [w,h,lw,lh,ox,oy] of [[390,844,201,721,5,10],[1440,900,840,790,12,10],[320,568,153,420,5,10]]){
  const p=ex.bambooPlayProjection(w,h,lw,lh,ox,oy);
  assert.equal(p.zoom*h,lh);
  assert.equal(w/2-p.x,ox+lw/2);
  assert.equal(h/2-p.y,oy+lh/2);
 }
});
test('Play frost follows close inspection monotonically and leaves a readable control-zone wash at normal framing',()=>{
 assert.equal(ex.bambooPlayFrost(3.4),1);
 assert.equal(ex.bambooPlayFrost(10),.44);
 for(let r=3.4;r<10;r+=.1)assert.ok(ex.bambooPlayFrost(r)>=ex.bambooPlayFrost(r+.1));
});
