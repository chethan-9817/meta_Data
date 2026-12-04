import {inspectAudio,verifyAudio} from './audio-files.js';
import {between,burnCovers,pointInPage,rotateCover} from './page-geometry.js';
import {openPDF,describePDF,rasterPage,exportPDF} from './document-pages.js';

const $=id=>document.getElementById(id);
const canvas=$('page-canvas');
let doc, audio, sourceURL, outputURL, sourceBytes, baseCanvas, page=0, edits=[], busy=false, start, draft;
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function controls(locked) {
  busy=locked;
  for(const id of ['file','rotate','export','cover-fields'])$(id).disabled=locked;
  $('prev').disabled=locked||page===0;
  $('next').disabled=locked||page>=edits.length-1;
  $('undo').disabled=locked||!edits[page]?.boxes.length;
}
function invalidate(){
  $('result').hidden=true;$('download').removeAttribute('href');
  $('clean-player').removeAttribute('src');$('clean-player').load();
  if(outputURL)URL.revokeObjectURL(outputURL);outputURL=null;
}
function freeCanvas(){if(baseCanvas)baseCanvas.width=baseCanvas.height=0;baseCanvas=null;canvas.width=canvas.height=0;}
async function reset(){
  invalidate();freeCanvas();audio=null;edits=[];page=0;draft=start=null;
  $('original').removeAttribute('src');$('original').load();
  if(sourceURL)URL.revokeObjectURL(sourceURL);sourceURL=null;
  for(const id of ['pdf','audio','inspected','export'])$(id).hidden=true;
  if(doc){const previous=doc;doc=null;await previous.destroy();}
}
function paint(){
  if(!baseCanvas)return;
  const context=canvas.getContext('2d');
  context.drawImage(baseCanvas,0,0);burnCovers(canvas,edits[page].boxes);
  if(draft)burnCovers(canvas,[draft]);
}
async function showPage(index){
  const {canvas:next}=await rasterPage(doc,index,edits[index].turn,1000);
  freeCanvas();page=index;baseCanvas=next;canvas.width=next.width;canvas.height=next.height;paint();
  $('page-label').textContent=`Page ${page+1} of ${edits.length}`;
  $('cover-count').textContent='Covers on this page: '+edits[page].boxes.length;
}
function fields(values){
  $('metadata').replaceChildren();
  for(const text of values.length?values:['No supported metadata fields detected.']){
    const li=document.createElement('li');li.textContent=text;$('metadata').append(li);
  }
}
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file||busy)return;controls(true);
  try {
    await reset();status('Inspecting file…');
    if(!file.size||file.size>20*1024*1024)throw Error('Choose a non-empty file up to 20 MiB.');
    sourceBytes=file.size;
    const data=new Uint8Array(await file.arrayBuffer());
    if(new TextDecoder().decode(data.subarray(0,5))==='%PDF-'){
      doc=await openPDF(data);edits=Array.from({length:doc.numPages},()=>({turn:0,boxes:[]}));
      fields(await describePDF(doc));await showPage(0);
      $('details').textContent='PDF · '+doc.numPages+' page(s)';$('pdf').hidden=false;
    } else {
      audio=inspectAudio(data);fields(audio.extras.map(n=>'Chunk or tag: '+n));
      $('details').textContent=audio.ext.toUpperCase()+' · '+audio.description;
      sourceURL=URL.createObjectURL(file);$('original').src=sourceURL;$('audio').hidden=false;
    }
    $('filename').textContent=file.name;$('inspected').hidden=$('export').hidden=false;
    status('Inspection complete.');
  } catch(error){await reset();status(error.message,true);}
  finally{controls(false);$('file').value='';}
};
async function changePage(index,rotate=false){
  if(busy||!doc)return;controls(true);start=draft=null;
  const previous=edits[page];
  try {
    if(rotate){edits[page]={turn:(previous.turn+90)%360,boxes:previous.boxes.map(rotateCover)};invalidate();}
    await showPage(index);status('Page ready.');
  }catch(error){if(rotate)edits[page]=previous;paint();status(error.message,true);}
  finally{controls(false);}
}
$('prev').onclick=()=>changePage(page-1);
$('next').onclick=()=>changePage(page+1);
$('rotate').onclick=()=>changePage(page,true);
function changed(){
  invalidate();paint();controls(false);
  $('cover-count').textContent='Covers on this page: '+edits[page].boxes.length;
}
function add(box){
  if(busy||!doc||box.w<=0||box.h<=0)return;
  edits[page].boxes.push(box);changed();
}
$('add').onclick=()=>{
  const box=Object.fromEntries(['x','y','w','h'].map(k=>[k,$(k).valueAsNumber/100]));
  if(Object.values(box).some(v=>!Number.isFinite(v)||v<0)||box.w<=0||box.h<=0||
     box.x+box.w>1.0000001||box.y+box.h>1.0000001){status('Choose positive dimensions and keep the box inside the page.',true);return;}
  add(box);
};
$('undo').onclick=()=>{edits[page].boxes.pop();changed();};
const point=e=>pointInPage(e.clientX,e.clientY,canvas.getBoundingClientRect());
canvas.onpointerdown=e=>{if(busy||!e.isPrimary||e.button!==0)return;canvas.setPointerCapture(e.pointerId);start=point(e);};
canvas.onpointermove=e=>{if(start&&e.isPrimary){draft=between(start,point(e));paint();}};
canvas.onpointerup=e=>{if(!start||!e.isPrimary)return;const box=between(start,point(e));start=draft=null;add(box);paint();};
canvas.onpointercancel=()=>{start=draft=null;paint();};
$('export').onclick=async()=>{
  if(busy)return;controls(true);invalidate();start=draft=null;paint();
  try {
    let blob,ext,summary;
    if(doc){
      blob=await exportPDF(doc,edits,status);ext='pdf';
      summary=doc.numPages+' page(s) reopened and rendered. Page dimensions checked. No original text layer or supported document metadata detected.';
    }else{
      status('Checking exported audio samples or frames…');
      blob=new Blob([audio.clean],{type:audio.mime});ext=audio.ext;
      verifyAudio(audio,new Uint8Array(await blob.arrayBuffer()));
      summary='Exported audio payload matches the original byte for byte. No supported extra chunks or ID3 tags remain.';
    }
    outputURL=URL.createObjectURL(blob);
    $('download').href=outputURL;$('download').download='cleaned-file.'+ext;
    $('clean-player').hidden=!!doc;if(audio)$('clean-player').src=outputURL;
    $('outcome').textContent=summary+' Original: '+sourceBytes.toLocaleString()+' bytes. Copy: '+blob.size.toLocaleString()+' bytes.';
    $('result').hidden=false;status('Verification complete.');$('download').focus();
  }catch(error){invalidate();status('Export could not be verified. '+error.message,true);}
  finally{controls(false);}
};
window.addEventListener('pagehide',()=>{if(sourceURL)URL.revokeObjectURL(sourceURL);if(outputURL)URL.revokeObjectURL(outputURL);});
