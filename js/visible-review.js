const descriptions = {
  face: ['Possible face','Someone familiar with this person could recognize them and learn they were there.'],
  qr: ['QR code','Someone could scan the code from your post. Check whether it links to a ticket, invitation or private document.'],
  text: ['Possible text','Look for a name, address, account handle, ID or vehicle plate here. A readable plate can link the same vehicle across posts.']
};
export function createReview(editor) {
  const canvas=document.getElementById('risk-preview');
  const message=document.getElementById('risk-status');
  const list=document.getElementById('risk-list');
  let photo, findings=[], worker, timer;

  function clear() {
    worker?.terminate(); worker=null; clearTimeout(timer);
    photo=null; findings=[]; list.replaceChildren();
    canvas.width=canvas.height=0; canvas.hidden=true;
    message.textContent='';
  }
  function render() {
    if (!photo) return;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(photo,0,0,canvas.width,canvas.height);
    list.replaceChildren();
    findings.forEach((box,index)=>{
      const covered=editor.boxes.some(b=>b.x<=box.x && b.y<=box.y &&
        b.x+b.width>=box.x+box.width && b.y+b.height>=box.y+box.height);
      const x=box.x*canvas.width/100, y=box.y*canvas.height/100;
      const w=box.width*canvas.width/100, h=box.height*canvas.height/100;
      ctx.fillStyle=covered?'#172420':'#ffd16644';
      ctx.fillRect(x,y,w,h);
      ctx.strokeStyle='#492a05';ctx.lineWidth=4;ctx.strokeRect(x,y,w,h);
      ctx.strokeStyle='#ffd166';ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);
      const tagY=Math.min(Math.max(0,y-18),Math.max(0,canvas.height-18));
      ctx.fillStyle='#462c0a';ctx.fillRect(x,tagY,25,18);
      ctx.fillStyle='white';ctx.font='bold 13px sans-serif';ctx.fillText(String(index+1),x+4,tagY+14);
      const [title,explanation]=descriptions[box.kind];
      const row=document.createElement('li'), heading=document.createElement('strong');
      heading.textContent=(index+1)+'. '+title;
      const p=document.createElement('p');p.textContent=explanation;
      const button=document.createElement('button');
      button.textContent=covered?'Covered':'Cover area '+(index+1);
      button.disabled=covered;
      button.onclick=()=>editor.cover(box);
      row.append(heading,p,button);list.append(row);
    });
  }
  async function scan(image) {
    clear();photo=image;
    message.textContent='Checking visible details on this device…';
    const scale=Math.min(1,960/Math.max(image.width,image.height));
    canvas.width=Math.max(1,Math.round(image.width*scale));
    canvas.height=Math.max(1,Math.round(image.height*scale));
    canvas.hidden=false;
    try {
      render();
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      worker=new Worker(new URL('./visible-worker.js',import.meta.url));
      const result=await new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(new Error('Visual scan timed out. Review the picture manually.')),15000);
        worker.onerror=()=>reject(new Error('Visual scanner unavailable. Review the picture manually.'));
        worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data.findings);
        worker.postMessage({width:canvas.width,height:canvas.height,pixels},[pixels.buffer]);
      });
      findings=result;
      message.textContent=result.length?result.length+' areas to review. Match the numbered outlines to the explanations below.':'No obvious matches in this scan. Check the photo yourself for other identifying clues.';
      render();
    } catch(error) { message.textContent=error.message; }
    finally { clearTimeout(timer); worker?.terminate();worker=null; }
  }
  return {clear,render,scan};
}
