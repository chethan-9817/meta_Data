import fs from 'node:fs';
import assert from 'node:assert/strict';
import {parse} from '../vendor/exifr/src/bundles/full.mjs';
import {validateJPEG,find,flatten} from '../js/metadata.js';
const file=name=>new File([fs.readFileSync(new URL('../assets/'+name,import.meta.url))],name);
const options={tiff:true,ifd0:true,ifd1:true,exif:true,gps:true,interop:true,xmp:true,iptc:true,icc:true,jfif:true,mergeOutput:false,reviveValues:false,translateValues:true,silentErrors:false,makerNote:false,userComment:true};
const tags=await parse(new Uint8Array(await file('sample.jpg').arrayBuffer()),options);
assert.equal(find(tags,'Make'),'Demo Camera Co.');assert.equal(find(tags,'Model'),'Detective One');assert.equal(find(tags,'DateTimeOriginal'),'2025:01:15 10:30:00');assert.equal(find(tags,'ISO'),'200');assert.equal(find(tags,'ExposureTime'),'0.008');assert.equal(find(tags,'FNumber'),'2.8');assert.equal(find(tags,'latitude'),'0');assert.equal(find(tags,'longitude'),'0');assert.equal(find(tags,'OffsetTimeOriginal'),undefined);
assert.deepEqual(await validateJPEG(file('sample.jpg')),{width:960,height:640});
const no=await parse(new Uint8Array(await file('no-exif.jpg').arrayBuffer()),options);assert.equal(find(no,'Model'),undefined);assert.equal(find(no,'GPSLatitude'),undefined);
for(let o=1;o<=8;o++){const f=file('orientation-'+o+'.jpg');await validateJPEG(f);const t=await parse(new Uint8Array(await f.arrayBuffer()),{translateValues:false});assert.equal(t.Orientation,o);}
for(const name of ['corrupted.jpg','unsupported.png','oversized-dimensions.jpg'])await assert.rejects(()=>validateJPEG(file(name)));
await assert.rejects(()=>validateJPEG(new Blob([new Uint8Array(15*1024*1024+1)])));
await assert.rejects(()=>validateJPEG(new Blob([])));
await validateJPEG(new File([file('sample.jpg')],'renamed.png'));
assert(Object.keys(flatten(tags)).some(k=>k.includes('GPSLatitude')));
console.log('PASS: sample expected values, raw timestamp, zero GPS, JPEG dimensions, no-EXIF, all 8 orientation tags, corrupt/unsupported/oversized/empty rejection, content-based detection.');
