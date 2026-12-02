import * as exifr from '../vendor/exifr/src/bundles/full.mjs';
self.onmessage=async({data})=>{
  try{
    // Keep dates as recorded strings; strict errors prevent a broken scan looking empty.
    const tags=await exifr.parse(data,{tiff:true,ifd0:true,ifd1:true,exif:true,gps:true,interop:true,xmp:true,iptc:true,icc:true,jfif:true,mergeOutput:false,reviveValues:false,translateValues:true,silentErrors:false,makerNote:false,userComment:true});
    self.postMessage({tags:tags||{}});
  }catch(error){self.postMessage({error:'Metadata scan failed: '+error.message});}
};
