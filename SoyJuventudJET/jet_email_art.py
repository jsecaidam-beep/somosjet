"""Original JET email collage assets: subtle print grain, ink, scribbles and cutouts.
No third-party images, fonts or textures are redistributed.
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import random, math, os
random.seed(2027)
ROOT=Path(__file__).resolve().parent
OUT=Path(os.environ.get('JET_ASSET_OUT',str(ROOT)))
OUT.mkdir(parents=True,exist_ok=True)
C={'violet':'#3d348b','blue':'#3f8efc','yellow':'#ffbc0a','green':'#006b3f','pink':'#ec0868','ink':'#171717','paper':'#f7f6f1','white':'#ffffff'}
def font(n):
    for p in [ROOT.parent/'assets'/'font-8.ttf',Path('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf')]:
        if p.exists():return ImageFont.truetype(str(p),n)
    return ImageFont.load_default()
def grain(im,amount=3.4,spots=3000):
    import numpy as np
    a=np.asarray(im.convert('RGB')).astype('int16')
    n=np.random.default_rng(2027).normal(0,amount,(a.shape[0],a.shape[1],1))
    im=Image.fromarray(np.clip(a+n,0,255).astype('uint8'),'RGB')
    d=ImageDraw.Draw(im,'RGBA');w,h=im.size
    for _ in range(spots):
        x=random.randrange(w);y=random.randrange(h)
        r=random.choice([0,0,0,1,1,2])
        d.ellipse((x,y,x+r,y+r),fill=(27,22,19,random.randint(7,29)))
    for _ in range(70):
        x=random.randrange(w);y=random.randrange(h)
        d.line([(x,y),(x+random.randrange(-14,15),y+random.randrange(-5,6))],fill=(31,23,18,random.randint(6,24)),width=1)
    return im
def text(im,pos,value,size,color,shadow=None):
    layer=Image.new('RGBA',im.size);d=ImageDraw.Draw(layer);f=font(size);x,y=pos
    if shadow:d.text((x+shadow[0],y+shadow[1]),value,font=f,fill=shadow[2])
    d.text((x,y),value,font=f,fill=color)
    im.paste(layer,(0,0),layer)
def checker():
    size=38;im=Image.new('RGBA',(size*14,size*7));d=ImageDraw.Draw(im)
    for j in range(7):
        for i in range(14):
            d.rectangle((i*size,j*size,(i+1)*size,(j+1)*size),fill=C['ink'] if (i+j)%2==0 else C['paper'])
    return im
def paste_rotated(im,src,angle,pos):
    src=src.rotate(angle,Image.Resampling.BICUBIC,expand=True)
    im.paste(src,pos,src)
def hero():
    im=Image.new('RGB',(1200,720),C['yellow']);d=ImageDraw.Draw(im)
    for r,w in [(455,35),(352,27),(255,24),(163,22),(74,22)]:
        cx,cy=1080,135
        d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=C['ink'],width=w)
    paste_rotated(im,checker(),-8,(700,465));d=ImageDraw.Draw(im)
    d.line([(25,125),(138,106),(270,121),(366,98)],fill=C['ink'],width=4,joint='curve')
    d.line([(1040,46),(1020,88),(1058,125),(1030,176)],fill=C['ink'],width=7,joint='curve')
    d.line([(44,605),(138,556),(220,563),(325,597),(390,576)],fill=C['ink'],width=5,joint='curve')
    d.ellipse((54,50,69,65),fill=C['pink']);d.ellipse((83,49,95,61),fill=C['violet'])
    cx,cy=1095,97
    for i in range(12):
        a=math.pi*i/6;r0=20;r1=75 if i%2==0 else 61
        d.line((cx+math.cos(a)*r0,cy+math.sin(a)*r0,cx+math.cos(a)*r1,cy+math.sin(a)*r1),fill=C['pink'],width=15)
    d.ellipse((cx-12,cy-12,cx+12,cy+12),fill=C['pink'])
    text(im,(70,52),'SOY JUVENTUD JET  /  INSCRIPCIONES',27,C['ink'])
    text(im,(61,185),'¡YA ESTÁS',132,C['ink'])
    text(im,(58,310),'DENTRO!',174,C['pink'],shadow=(11,13,C['ink']))
    tape=Image.new('RGBA',(730,88));td=ImageDraw.Draw(tape)
    td.polygon([(4,7),(718,0),(728,79),(13,88)],fill=C['ink'])
    td.text((32,18),'INSCRIPCIÓN CONFIRMADA  ↗',font=font(33),fill=C['white'])
    paste_rotated(im,tape,3,(62,535))
    d=ImageDraw.Draw(im)
    d.rectangle((1040,568,1166,686),fill=C['violet'])
    d.ellipse((1063,586,1144,666),outline=C['paper'],width=11)
    d.ellipse((1090,613,1116,640),fill=C['pink'])
    d.line((45,700,1160,700),fill=C['ink'],width=3)
    return grain(im,3.4,4100)
def divider():
    im=Image.new('RGB',(1200,210),C['paper']);d=ImageDraw.Draw(im)
    for x in range(-20,1300,46):
        d.polygon([(x,110),(x+22,110),(x+5,210),(x-17,210)],fill=C['ink'])
    d.rectangle((0,0,1200,103),fill=C['violet'])
    for r in (170,120,70):
        d.ellipse((890-r,55-r,890+r,55+r),outline=C['yellow'],width=14)
    pts=[(int(120+t*5.8),int(53+26*math.sin(t*.13)+10*math.sin(t*.29))) for t in range(140)]
    d.line(pts,fill=C['paper'],width=6,joint='curve')
    for i in range(8):
        a=math.pi*i/4;x,y=1080,42
        d.line((x+math.cos(a)*10,y+math.sin(a)*10,x+math.cos(a)*40,y+math.sin(a)*40),fill=C['pink'],width=9)
    return grain(im,2.8,1400)
if __name__=='__main__':
    for name,img in [('email-hero.png',hero()),('email-divider.png',divider())]:
        p=OUT/name
        img.quantize(colors=128,method=Image.Quantize.FASTOCTREE).save(p,optimize=True)
        print(name,p.stat().st_size,'bytes')
