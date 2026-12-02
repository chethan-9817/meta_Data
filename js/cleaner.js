import {applyCovers} from './redaction.js';
export async function decode(file){
  if(!globalThis.createImageBitmap)throw new Error('This browser cannot safely decode this image. Try a current Chrome, Edge or Firefox.');
  // The browser applies all EXIF orientation transforms, including mirrors, once.
  try{return await createImageBitmap(file,{imageOrientation:'from-image'});}
  catch{throw new Error('The browser could not decode this JPEG. It may be damaged.');}
}
export async function clean(bitmap, boxes = []){
  const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
  try{
    const context=canvas.getContext('2d');if(!context)throw new Error('Canvas is unavailable.');
    context.drawImage(bitmap,0,0);
    applyCovers(context, boxes, bitmap.width, bitmap.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.92));
    if(!blob || blob.type!=='image/jpeg')throw new Error('JPEG export failed.');
    return blob;
  }finally{canvas.width=canvas.height=0;}
}
