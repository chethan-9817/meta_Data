from PIL import Image, ImageDraw, ImageFont
from reportlab.graphics.barcode.qr import QrCodeWidget
from pathlib import Path
import subprocess, tempfile
root=Path(__file__).resolve().parents[1]
def run(im, expected):
    with tempfile.TemporaryDirectory() as tmp:
        name=Path(tmp)/'pixels.bin'
        name.write_bytes(im.convert('RGBA').tobytes())
        subprocess.run(['node',str(root/'tests/visible-review.cjs'),str(name),str(im.width),str(im.height),expected],check=True)
run(Image.new('RGB',(360,240),'gray'),'empty')
qr=QrCodeWidget('fictional demo ticket').qr
qr.make()
im=Image.new('RGB',(400,300),'white');d=ImageDraw.Draw(im)
for y,row in enumerate(qr.modules):
    for x,on in enumerate(row):
        if on:d.rectangle((200+x*5,70+y*5,204+x*5,74+y*5),fill='black')
run(im,'qr,63,41')
d.text((18,220),'DEMO 0123',font=ImageFont.load_default(size=26),fill='black')
run(im,'text,16,80')
cert=Image.open(root/'assets/practice-certificate.jpg')
cert.thumbnail((960,960))
run(cert,'text,50,48')
