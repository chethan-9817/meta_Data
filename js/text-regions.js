// Locate groups of similarly sized strokes. This proposes areas for human review;
// it does not transcribe a name, address, or registration number.
function findTextRows(gray, width, height) {
  const stride = width + 1;
  const sums = new Uint32Array(stride * (height + 1));
  const ink = new Uint8Array(gray.length);
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += gray[y * width + x];
      const i = (y + 1) * stride + x + 1;
      sums[i] = sums[i - stride] + row;
    }
  }
  // Compare each pixel with its local background, including light lettering.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const left = Math.max(0,x-10), right = Math.min(width,x+11);
      const top = Math.max(0,y-10), bottom = Math.min(height,y+11);
      const total = sums[bottom*stride+right]-sums[top*stride+right]
                  - sums[bottom*stride+left]+sums[top*stride+left];
      const i = y*width+x;
      const contrast = gray[i] - total/((bottom-top)*(right-left));
      ink[i] = contrast < -32 ? 1 : contrast > 48 ? 2 : 0;
    }
  }
  const stack = new Int32Array(gray.length);
  const letters = [];
  for (let i=0; i<ink.length; i++) {
    const polarity = ink[i];
    if (!polarity) continue;
    let left=width, right=0, top=height, bottom=0, count=0, depth=1;
    stack[0]=i; ink[i]=0;
    while (depth) {
      const p=stack[--depth], x=p%width, y=Math.floor(p/width);
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y); count++;
      for (let ny=Math.max(0,y-1); ny<=Math.min(height-1,y+1); ny++) {
        for (let nx=Math.max(0,x-1); nx<=Math.min(width-1,x+1); nx++) {
          const next=ny*width+nx;
          if (ink[next]===polarity) { ink[next]=0; stack[depth++]=next; }
        }
      }
    }
    const w=right-left+1, h=bottom-top+1;
    if (h>=5 && h<=height*.17 && w<=h*1.6 && w>=1 && count>=6 && count>=w*h*.12)
      letters.push({left,right,top,bottom,h,polarity});
  }
  letters.sort((a,b)=>a.left-b.left);
  const rows=[];
  // Nearby letters must have compatible heights, baselines and spacing.
  for (const letter of letters.slice(0,12000)) {
    let best=null, bestCost=Infinity;
    for (let i=rows.length-1; i>=0; i--) {
      const row=rows[i], gap=letter.left-row.right;
      if (row.polarity!==letter.polarity || gap<0 || gap>row.h*1.5) continue;
      const ratio=letter.h/row.h, delta=Math.abs(letter.bottom-row.baseline);
      if (ratio<.48 || ratio>1.85 || delta>row.h*.45) continue;
      if (gap+delta<bestCost) { best=row; bestCost=gap+delta; }
    }
    if (!best) {rows.push({...letter,baseline:letter.bottom,n:1});continue;}
    best.right=letter.right; best.bottom=Math.max(best.bottom,letter.bottom);
    best.top=Math.min(best.top,letter.top); best.n++;
    best.baseline=.75*best.baseline+.25*letter.bottom;
    best.h=.75*best.h+.25*letter.h;
  }
  return rows.filter(r=>r.n>=4 && r.right-r.left>2.3*r.h)
    .sort((a,b)=>b.n-a.n).slice(0,16).map(r=>({
      kind:'text', x:r.left-3,y:r.top-3,width:r.right-r.left+7,height:r.bottom-r.top+7
    }));
}
