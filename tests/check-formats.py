"""Development QA: Pillow, PyMuPDF, imageio-ffmpeg; Node with @napi-rs/canvas."""
from pathlib import Path
import struct, wave, math, subprocess as sp, tempfile
from io import BytesIO
import pymupdf as pdf
import imageio_ffmpeg
from PIL import Image, ImageChops, ImageStat
root=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as temp:
    d=Path(temp); raw=BytesIO()
    with wave.open(raw,'wb') as out:
        out.setparams((1,2,16000,0,'NONE',''))
        out.writeframes(b''.join(struct.pack('<h',int(5000*math.sin(i/8))) for i in range(16000)))
    wav=bytearray(raw.getvalue()); chunk=b'INFOINAM'+struct.pack('<I',6)+b'Demo!\0'
    wav+=b'LIST'+struct.pack('<I',len(chunk))+chunk
    wav[4:8]=struct.pack('<I',len(wav)-8); (d/'input.wav').write_bytes(wav)
    ff=imageio_ffmpeg.get_ffmpeg_exe()
    sp.run([ff,'-v','error','-i',str(d/'input.wav'),'-metadata','title=Demo','-id3v2_version','4',str(d/'input.mp3')],check=True)
    doc=pdf.open()
    for i in range(2):
        page=doc.new_page(width=320,height=220)
        for x,y,w,h,color in [(0,0,160,110,(.7,.1,.1)),(160,0,160,110,(.1,.7,.1)),(0,110,160,110,(.1,.1,.7))]:
            page.draw_rect(pdf.Rect(x,y,x+w,y+h),fill=color)
        page.insert_text((20,50),'Private text')
        if not i:
            page.set_cropbox(pdf.Rect(8,10,290,205));page.set_rotation(90)
    doc.set_metadata({'author':'Demo Author','title':'Demo private title'})
    doc.save(d/'input.pdf')
    sp.run(['node',str(root/'audio-pdf.mjs'),str(d)],check=True)
    cleaned=pdf.open(stream=(d/'out.pdf').read_bytes(),filetype='pdf')
    assert not cleaned.metadata['author'] and not cleaned.metadata['title']
    for i in range(2):
        def preview(p):
            pix=p.get_pixmap(alpha=False);return Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
        expected=preview(doc[i]); actual=preview(cleaned[i])
        assert cleaned[i].get_text()=='' and len(cleaned[i].get_images())==1
        if not i:
            expected=expected.transpose(Image.Transpose.ROTATE_270)
            w,h=expected.size
            # Original box (.125,.25,.375,.125) rotated clockwise independently.
            assert max(abs(a-b) for a,b in zip(actual.getpixel((int(.68*w),int(.31*h))),(23,36,32)))<12
            left,top,right,bottom=int(.625*w)-2,int(.125*h)-2,int(.75*w)+3,int(.5*h)+3
            expected.paste(actual.crop((left,top,right,bottom)),(left,top))
        assert actual.size==expected.size
        diff=ImageStat.Stat(ImageChops.difference(expected,actual)).mean
        assert max(diff)<7, (i,diff,[(expected.getpixel((x,y)),actual.getpixel((x,y))) for x,y in [(20,20),(200,20),(20,120),(200,120)]])
    for ext in ['wav','mp3']:
        def pcm(which):
            return sp.check_output([ff,'-v','error','-i',str(d/(which+'.'+ext)),'-f','s16le','-'])
        assert pcm('input')==pcm('out')
    print('Independent PDF cover placement, cropped page rotation, untouched page and decoded audio checks passed.')
