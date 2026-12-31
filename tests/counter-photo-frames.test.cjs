const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const manifest = require('../src/lib/responsive-images.json');
const exportsValue = {};
const code = ts.transpileModule(readFileSync('src/lib/counterPhotoFrames.ts','utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
vm.runInNewContext(code,{ exports: exportsValue, require: () => manifest });
const { counterPhotoFrame } = exportsValue;
const photo = base => {
  const src = Object.keys(manifest).find(key => manifest[key].base.endsWith('/'+base));
  assert.ok(src,base);
  return counterPhotoFrame(src);
};
const range = (frame, dimension) => {
  const start = -parseFloat(frame.image[dimension==='x'?'left':'top']);
  const size = parseFloat(frame.image[dimension==='x'?'width':'height']);
  return [start/size,(100+start)/size];
};

test('unreviewed catalogue uploads safely contain the entire photo, while reviewed display windows are source-specific',()=>{
  const frame=counterPhotoFrame('https://example.invalid/new-photo.jpg');
  assert.equal(frame.mode,'unreviewed');
  assert.equal(frame.image.objectFit,'contain');
  const distinct = new Map(Object.keys(manifest).map(src=>[manifest[src].base,counterPhotoFrame(src)]).filter(([,f])=>f.mode!=='unreviewed'));
  assert.equal(distinct.size,39);
  for(const f of distinct.values()){
    if(f.mode==='cover') continue;
    assert.equal(f.image.maxWidth,'none');
    for(const dim of ['x','y']) {
      const [min,max]=range(f,dim);
      assert.ok(min>=-1e-7&&max<=1.000001&&max>min);
    }
    assert.ok(f.widthScale>=1);
    if(f.mode==='crop'){
      assert.equal(f.window.width,'100%');
      assert.equal(f.window.height,'100%');
    }
  }
});

test('hat photos remove only the baked horizontal bars while retaining both sides of the brim',()=>{
  const cream=photo('9c46a0e9c8f02d42'),black=photo('34ea7294c7b1875e');
  for(const [frame,min,max] of [[cream,164,1053],[black,138,1042]]){
    assert.equal(frame.mode,'crop');
    const [left,right]=range(frame,'x'),[top,bottom]=range(frame,'y');
    assert.ok(left<min/1200&&right>max/1200);
    assert.ok(top>=150/1200&&bottom<=1050/1200);
  }
});

test('tray and coaster remove baked bars, the full fan keeps its existing composition, and group/portrait views contain the unpadded photograph',()=>{
  const tray=photo('c2c29a1f7e2de5b5'),coaster=photo('0d2445f8e0b20905');
  assert.equal(tray.mode,'crop');
  assert.equal(coaster.mode,'crop');
  assert.ok(range(tray,'y')[0]>=150/1200&&range(tray,'y')[1]<=1050/1200);
  assert.ok(range(coaster,'x')[0]>=150/1200&&range(coaster,'x')[1]<=1050/1200);
  assert.equal(photo('e40ba16cd315bc3a').mode,'cover');
  for(const key of ['3948da5e57e69f50','712537444de0430d','9948b4f0476132ee','beaa82c3d12c2181']){
    assert.equal(photo(key).mode,'contained');
  }
});
