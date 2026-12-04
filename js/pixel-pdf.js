// A fresh PDF contains only the catalog, page tree, JPEG images and drawing commands.
export function buildPixelPDF(pages) {
  const parts=[], offsets=[0], enc=new TextEncoder();
  let length=0;
  function write(value){const part=typeof value==='string'?enc.encode(value):value;parts.push(part);length+=part.byteLength;}
  function object(id,content){offsets[id]=length;write(id+' 0 obj\n');write(content);write('\nendobj\n');}
  write('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((p,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  pages.forEach((page,i)=>{
    const {width,height,pixelsWide,pixelsHigh,jpeg}=page, id=3+i*3;
    const w=width.toFixed(4),h=height.toFixed(4);
    object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /PageImage ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
    offsets[id+1]=length;
    write(`${id+1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelsWide} /Height ${pixelsHigh} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.byteLength} >>\nstream\n`);
    write(jpeg);write('\nendstream\nendobj\n');
    const draw=`q ${w} 0 0 ${h} 0 0 cm /PageImage Do Q\n`;
    object(id+2,`<< /Length ${draw.length} >>\nstream\n${draw}endstream`);
  });
  const xref=length;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const offset of offsets.slice(1))write(String(offset).padStart(10,'0')+' 00000 n \n');
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts,{type:'application/pdf'});
}
