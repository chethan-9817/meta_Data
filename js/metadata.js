export const LIMITS = {bytes:15*1024*1024, pixels:24000000, side:8000};
// Inspect JPEG markers before allocating a full decoded image. Names/MIME are not trusted.
export async function validateJPEG(file) {
  if (!file.size) throw new Error('This file is empty. Choose a JPEG photo.');
  if (file.size > LIMITS.bytes) throw new Error('This file exceeds the 15 MiB size limit.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0]!==255 || bytes[1]!==216) throw new Error('Unsupported file content. Please choose a JPEG, not PNG, WebP, HEIC or another format.');
  let i=2, width=0, height=0, ended=false, scans=0;
  while(i<bytes.length){
    if(bytes[i++]!==255) throw new Error('Invalid JPEG marker structure.');
    while(bytes[i]===255)i++;
    const marker=bytes[i++];
    if(marker===217){ended=true;break;}
    if(marker===216 || marker===0) throw new Error('Invalid JPEG marker.');
    if(marker>=208 && marker<=215)continue;
    const length=(bytes[i]<<8)|bytes[i+1];
    if(length<2 || i+length>bytes.length)throw new Error('Truncated or corrupted JPEG segment.');
    if([192,193,194].includes(marker)){
      if(length<8)throw new Error('Invalid JPEG dimensions.');
      height=(bytes[i+3]<<8)|bytes[i+4]; width=(bytes[i+5]<<8)|bytes[i+6];
    } else if(marker>=195 && marker<=207 && ![196,200,204].includes(marker)) throw new Error('This JPEG encoding is unsupported. Use a baseline or progressive JPEG.');
    i+=length;
    if(marker===218){
      scans++;
      // Scan compressed bytes until a real marker; escaped FF00 and restart markers are data.
      while(i<bytes.length){
        if(bytes[i]===255 && bytes[i+1]!==0 && !(bytes[i+1]>=208 && bytes[i+1]<=215))break;
        i+=bytes[i]===255 ? 2 : 1;
      }
    }
  }
  if(!ended || !scans || !width || !height)throw new Error('Incomplete or corrupted JPEG. A complete image is required.');
  if(width>LIMITS.side || height>LIMITS.side || width*height>LIMITS.pixels)throw new Error('Image exceeds the 24 megapixel or 8,000 px per-side limit. Resize it first.');
  return {width,height};
}
export function inspect(file){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./parser-worker.js',import.meta.url),{type:'module'});
    const timer=setTimeout(()=>{worker.terminate();reject(new Error('Metadata inspection timed out. This file could not be fully scanned.'));},10000);
    const finish=()=>{clearTimeout(timer);worker.terminate();};
    worker.onmessage=({data})=>{finish();data.error?reject(new Error(data.error)):resolve(data.tags);};
    worker.onerror=()=>{finish();reject(new Error('Metadata parser could not run. Use a local web server and check the bundled vendor file.'));};
    worker.postMessage(file);
  });
}
export function flatten(object,prefix='',out={}){
  for(const [key,value] of Object.entries(object||{})){
    const name=prefix?prefix+'.'+key:key;
    if(value && typeof value==='object' && !Array.isArray(value) && !ArrayBuffer.isView(value))flatten(value,name,out);
    else out[name]=ArrayBuffer.isView(value)?`Binary field (${value.byteLength} bytes)`:Array.isArray(value)?JSON.stringify(value):String(value);
  } return out;
}
export function find(tags,key){
  const flat=flatten(tags);return Object.entries(flat).find(([path])=>path.split('.').pop()===key)?.[1];
}
export const categories=[
  {title:'Device',keys:['Make','Model'],help:'The manufacturer and model can identify the kind of device used.'},
  {title:'Date & time',keys:['DateTimeOriginal','CreateDate','OffsetTimeOriginal'],help:'A capture time can reveal when a photo was taken. No timezone is assumed if an offset is absent.'},
  {title:'Location',keys:['latitude','longitude','GPSLatitude','GPSLatitudeRef','GPSLongitude','GPSLongitudeRef'],help:'GPS fields may reveal a capture location. Coordinates are never sent to a map.'},
  {title:'Camera settings',keys:['ISO','ExposureTime','FNumber','Flash'],help:'ISO is light sensitivity; exposure is in seconds; FNumber is aperture; flash describes lighting.'},
  {title:'Software',keys:['Software','CreatorTool'],help:'Software names may reveal which app processed or edited the photo.'}
];
