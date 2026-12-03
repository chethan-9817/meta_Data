// Libraries run locally in a disposable worker. jsfeat expects a window alias.
self.window = self;
importScripts('../vendor/visible/jsfeat.js','../vendor/visible/face.js',
              '../vendor/visible/qr.js','text-regions.js');
self.onmessage = ({data:{pixels,width,height}}) => {
  try {
    const gray = new jsfeat.matrix_t(width,height,jsfeat.U8_t|jsfeat.C1_t);
    jsfeat.imgproc.grayscale(pixels,width,height,gray);
    const findings = [];
    // A bounded grayscale pyramid keeps face scanning affordable on phones.
    const scale=Math.min(1,400/Math.max(width,height));
    const fw=Math.max(1,Math.round(width*scale)), fh=Math.max(1,Math.round(height*scale));
    if (Math.min(fw,fh)>=32) {
      let faceImage=gray;
      if (fw!==width || fh!==height) {
        faceImage=new jsfeat.matrix_t(fw,fh,jsfeat.U8_t|jsfeat.C1_t);
        jsfeat.imgproc.resample(gray,faceImage,fw,fh);
      }
      const detector=jsfeat.bbf;
      detector.prepare_cascade(detector.face_cascade);
      const pyramid=detector.build_pyramid(faceImage,24,24,4);
      const hits=detector.detect(pyramid,detector.face_cascade);
      for (const face of detector.group_rectangles(hits,2).slice(0,16)) {
        findings.push({kind:'face',x:(face.x-face.width*.12)*width/fw,
          y:(face.y-face.height*.20)*height/fh,width:face.width*1.24*width/fw,
          height:face.height*1.4*height/fh});
      }
    }
    const qr=jsQR(pixels,width,height);
    if(qr) {
      // Use only the corners. Never display, store or open the decoded payload.
      const points=['topLeftCorner','topRightCorner','bottomLeftCorner','bottomRightCorner'].map(k=>qr.location[k]);
      const x=Math.min(...points.map(p=>p.x))-3, y=Math.min(...points.map(p=>p.y))-3;
      findings.push({kind:'qr',x,y,width:Math.max(...points.map(p=>p.x))-x+3,
                     height:Math.max(...points.map(p=>p.y))-y+3});
    }
    findings.push(...findTextRows(gray.data.subarray(0,width*height),width,height));
    const normalized=findings.map(({kind,x,y,width:w,height:h})=>{
      const left=Math.max(0,x),top=Math.max(0,y);
      return {kind,x:100*left/width,y:100*top/height,
        width:100*(Math.min(width,x+w)-left)/width,height:100*(Math.min(height,y+h)-top)/height};
    });
    self.postMessage({findings:normalized});
  } catch { self.postMessage({error:'Visual scan could not finish. Review the image manually.'}); }
};
