const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const exportsObj={};
vm.runInNewContext(ts.transpileModule(readFileSync('src/lib/bambooStoryTurn.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports:exportsObj});
const {bambooEntryProgress,bambooRotationProgress}=exportsObj;
test('body turn begins as the visible chapter enters, but the native sequence is unmodified',()=>{
  assert.equal(bambooEntryProgress(0,684,844),0);
  assert.ok(bambooEntryProgress(1,684,844)>0);
  assert.equal(bambooEntryProgress(684,684,844),1);
  assert.equal(bambooEntryProgress(100,1200,844),0);
  assert.equal(bambooRotationProgress(0,0),0);
  assert.ok(bambooRotationProgress(0,.01)>0);
  assert.equal(bambooRotationProgress(0,1),.1);
  for(const p of [.23,.33,.39,.57,.76,.79,1])assert.equal(bambooRotationProgress(p,1),p);
});
test('body rotation progress remains strictly forward monotonic and exactly reversible across the handoff',()=>{
 let previous=-1;const forward=[];
 for(let i=0;i<=1000;i++){
   const p=i/1000;
   const rp=bambooRotationProgress(p,1);
   assert.ok(rp>previous); previous=rp; forward.push(rp);
 }
 for(let i=1000;i>=0;i--)assert.equal(bambooRotationProgress(i/1000,1),forward[i]);
 assert.ok(Math.abs(bambooRotationProgress(.000001,1)-.1)<.000001);
 assert.ok(Math.abs(bambooRotationProgress(.229999,1)-.229999)<.00000001);
});
