// Coordinates are fractions of the visible, rotated page. CSS zoom never enters the export math.
export function rotateCover({x,y,w,h}) {return {x:1-y-h,y:x,w:h,h:w};}
export function pointInPage(clientX,clientY,bounds) {
  const clamp=n=>Math.min(1,Math.max(0,n));
  return {x:clamp((clientX-bounds.left)/bounds.width),y:clamp((clientY-bounds.top)/bounds.height)};
}
export function between(a,b) {
  return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)};
}
export function burnCovers(canvas,boxes) {
  const ctx=canvas.getContext('2d');ctx.fillStyle='#172420';
  for(const b of boxes) {
    const x=Math.floor(b.x*canvas.width),y=Math.floor(b.y*canvas.height);
    ctx.fillRect(x,y,Math.ceil((b.x+b.w)*canvas.width)-x,Math.ceil((b.y+b.h)*canvas.height)-y);
  }
}
