"""Reproducible, non-sensitive fixtures. Requires Pillow only for development."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from PIL.TiffImagePlugin import IFDRational as R
root=Path(__file__).resolve().parents[1]
out=root/'assets'
image=Image.new('RGB',(960,640),'#bce3dd')
d=ImageDraw.Draw(image)
d.ellipse((670,65,790,185),fill='#ffe0a2')
d.polygon([(0,420),(230,140),(480,420)],fill='#527b83')
d.polygon([(250,440),(570,170),(960,440)],fill='#315664')
d.polygon([(168,215),(230,140),(291,215)],fill='#edf7ee')
d.rectangle((0,420,960,640),fill='#387d81')
d.polygon([(0,540),(180,480),(400,520),(700,480),(960,550),(960,640),(0,640)],fill='#194754')
d.text((40,570),'A FICTIONAL PLACE / A REAL METADATA SCAN',fill='#edfaf5',font=ImageFont.load_default(size=23))
exif=Image.Exif()
exif[271]='Demo Camera Co.';exif[272]='Detective One';exif[305]='Privacy Lab 1.0'
exif[34665]={36867:'2025:01:15 10:30:00',34855:200,33434:R(1,125),33437:R(28,10),37385:0}
exif[34853]={1:'N',2:(R(0),R(0),R(0)),3:'E',4:(R(0),R(0),R(0))}
image.save(out/'sample.jpg',quality=92,exif=exif)
image.save(out/'no-exif.jpg',quality=92)
corners=Image.new('RGB',(120,80));draw=ImageDraw.Draw(corners)
draw.rectangle((0,0,59,39),fill=(240,30,30));draw.rectangle((60,0,119,39),fill=(30,220,30))
draw.rectangle((0,40,59,79),fill=(30,30,230));draw.rectangle((60,40,119,79),fill=(230,220,30))
for orientation in range(1,9):
    ex=Image.Exif();ex[274]=orientation;corners.save(out/f'orientation-{orientation}.jpg',quality=98,exif=ex)
(out/'corrupted.jpg').write_bytes((out/'sample.jpg').read_bytes()[:500])
(out/'unsupported.png').write_bytes(b'\x89PNG\r\n\x1a\n')
big=bytearray((out/'no-exif.jpg').read_bytes());i=big.find(b'\xff\xc0');big[i+5:i+7]=(9000).to_bytes(2,'big');(out/'oversized-dimensions.jpg').write_bytes(big)
# Independent numeric-tag checks; does not use the application's parser.
check=Image.open(out/'sample.jpg');e=check.getexif()
assert check.size==(960,640) and e[271]=='Demo Camera Co.' and e[272]=='Detective One'
assert e.get_ifd(34665)[36867]=='2025:01:15 10:30:00'
assert tuple(e.get_ifd(34853)[2])==(0,0,0) and tuple(e.get_ifd(34853)[4])==(0,0,0)
assert not Image.open(out/'no-exif.jpg').getexif()
print('Fixtures generated; independent Pillow expectations PASS')
