// Exercise the actual worker, including vendored detection code, on decoded pixels.
// Run: python tests/check-visible.py (Pillow + ReportLab; development only).
const vm = require('node:vm'), fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const [raw,w,h,expected] = process.argv.slice(2);
const scriptDir=path.resolve(__dirname,'../js');
let result;
const scope=vm.createContext({console,Uint8ClampedArray,postMessage:data=>{result=data;}});
scope.self=scope;
scope.importScripts=(...names)=>names.forEach(name=>vm.runInContext(fs.readFileSync(path.join(scriptDir,name),'utf8'),scope));
scope.importScripts('visible-worker.js');
scope.onmessage({data:{pixels:new Uint8ClampedArray(fs.readFileSync(raw)),width:Number(w),height:Number(h)}});
assert(!result.error,result.error);
const hits=result.findings;
if(expected==='empty') assert.equal(hits.length,0);
else {
  const [kind,cx,cy]=expected.split(',');
  assert(hits.some(b=>b.kind===kind && b.x<=Number(cx) && b.y<=Number(cy) &&
    b.x+b.width>=Number(cx) && b.y+b.height>=Number(cy)),JSON.stringify(hits));
}
console.log('PASS',expected, hits.map(b=>b.kind).join(' '));
