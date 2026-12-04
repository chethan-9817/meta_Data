import {burnCovers} from './page-geometry.js';
import {buildPixelPDF} from './pixel-pdf.js';
let pdfjs;
export async function openPDF(data) {
  if(!pdfjs) {
    pdfjs=await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href;
  }
  const task=pdfjs.getDocument({data,isEvalSupported:false, useSystemFonts:true,
    enableXfa:false,stopAtErrors:true,disableFontFace:false, maxImageSize:24000000});
  let doc;
  try {
    doc=await task.promise;
    if(doc.numPages>20)throw Error('This browser tool supports up to 20 PDF pages.');
    return doc;
  } catch(error) {
    await task.destroy();
    if(error.name==='PasswordException')throw Error('Password-protected PDFs are unsupported.');
    throw error;
  }
}
export async function describePDF(doc) {
  const {info,metadata}=await doc.getMetadata();
  const keys=['Title','Author','Subject','Keywords','Creator','Producer','CreationDate','ModDate'];
  const fields=keys.filter(key=>info[key]).map(key=>key+': '+String(info[key]).slice(0,250));
  if(info.Custom && Object.keys(info.Custom).length)fields.push('Custom document properties present');
  if(metadata)fields.push('Embedded XMP metadata present');
  return fields;
}
export async function rasterPage(doc,index,turn,limit) {
  const page=await doc.getPage(index+1);
  const rotation=(page.rotate+turn)%360;
  const size=page.getViewport({scale:1,rotation});
  if(!Number.isFinite(size.width+size.height)|| Math.min(size.width,size.height)<1 ||
    Math.max(size.width,size.height)>14400)throw Error('Unsupported PDF page dimensions.');
  const scale=Math.min(2,limit/Math.max(size.width,size.height));
  const viewport=page.getViewport({scale,rotation});
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
  try {
    await page.render({canvasContext:canvas.getContext('2d'),viewport,background:'white'}).promise;
    return {canvas,width:size.width,height:size.height};
  } catch(error){canvas.width=canvas.height=0;throw error;}
}
export async function exportPDF(doc,edits,progress) {
  const pages=[];
  for(let i=0;i<doc.numPages;i++){
    progress('Rendering page '+(i+1)+' of '+doc.numPages+'…');
    const {canvas,width,height}=await rasterPage(doc,i,edits[i].turn,1800);
    try {
      burnCovers(canvas,edits[i].boxes);
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.93));
      if(image?.type!=='image/jpeg')throw Error('Could not encode PDF page.');
      pages.push({width,height,pixelsWide:canvas.width,pixelsHigh:canvas.height,jpeg:new Uint8Array(await image.arrayBuffer())});
    } finally {canvas.width=canvas.height=0;}
  }
  const blob=buildPixelPDF(pages);
  progress('Reopening and checking each exported page…');
  const output=await openPDF(new Uint8Array(await blob.arrayBuffer()));
  try {
    if(output.numPages!==pages.length || (await describePDF(output)).length)throw Error('Exported PDF failed document checks.');
    for(let i=0;i<output.numPages;i++) {
      const page=await output.getPage(i+1),size=page.getViewport({scale:1});
      if(Math.abs(size.width-pages[i].width)>.001 || Math.abs(size.height-pages[i].height)>.001 ||
        (await page.getTextContent()).items.length)throw Error('Exported page failed verification.');
      const {canvas}=await rasterPage(output,i,0,600);
      try {
        for(const box of edits[i].boxes) {
          if(box.w*canvas.width<8 || box.h*canvas.height<8)continue;
          const x=Math.floor((box.x+box.w/2)*canvas.width), y=Math.floor((box.y+box.h/2)*canvas.height);
          const rgb=canvas.getContext('2d').getImageData(x,y,1,1).data;
          if([0,1,2].some(k=>Math.abs(rgb[k]-[23,36,32][k])>36))throw Error('Exported cover did not match the page preview.');
        }
      } finally {canvas.width=canvas.height=0;}
    }
  } finally {await output.destroy();}
  return blob;
}
