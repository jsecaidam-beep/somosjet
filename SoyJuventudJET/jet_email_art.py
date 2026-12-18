"""Original Soy Juventud JET email artwork: printed-paper collage and editorial objects.
All shapes/textures are programmatically drawn, no external image licensing or tracking.
Run: python SoyJuventudJET/jet_email_art.py
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import random, math, os
import numpy as np

ROOT = Path(__file__).resolve().parent
OUT = Path(os.environ.get("JET_ASSET_OUT", str(ROOT / "assets")))
OUT.mkdir(parents=True, exist_ok=True)
random.seed(2027)
C = {
    "violet": "#3d348b", "blue": "#3f8efc", "sky": "#70c4fa",
    "yellow": "#ffbc0a", "lemon": "#ffe84c", "green": "#129864",
    "pink": "#ec0868", "hotpink": "#f50b79", "ink": "#171717",
    "paper": "#f7f6f1", "white": "#ffffff",
}

def font(size):
    choices = [
        ROOT.parent / "assets" / "font-8.ttf",
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"),
    ]
    for path in choices:
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()

def fit(draw, label, max_width, max_size, min_size=24):
    for size in range(max_size, min_size - 1, -2):
        f = font(size)
        if draw.textbbox((0,0), label, font=f)[2] <= max_width:
            return f
    return font(min_size)

def write(draw, xy, value, size, color, shadow=None, max_width=None, spacing=0):
    f = fit(draw, value, max_width, size) if max_width else font(size)
    if shadow:
        draw.text((xy[0]+shadow[0], xy[1]+shadow[1]), value, font=f, fill=shadow[2])
    draw.text(xy, value, font=f, fill=color)
    return f

def paper(im, strength=2.5, dots=2800):
    arr = np.asarray(im.convert("RGB")).astype(np.int16)
    noise = np.random.default_rng(2027).normal(0, strength, (arr.shape[0], arr.shape[1], 1))
    arr = np.uint8(np.clip(arr + noise, 0, 255))
    result = Image.fromarray(arr, "RGB")
    d = ImageDraw.Draw(result, "RGBA")
    w, h = result.size
    for _ in range(dots):
        x = random.randrange(w)
        y = random.randrange(h)
        r = random.choices((0,1,2), (8,4,1))[0]
        d.ellipse((x,y,x+r,y+r), fill=(15,12,10,random.randint(9,31)))
    for _ in range(max(35,dots//75)):
        x = random.randrange(w)
        y = random.randrange(h)
        d.line((x,y,x+random.randint(-19,19),y+random.randint(-5,5)),fill=(30,24,20,random.randint(9,30)),width=1)
    return result

def save(im, name):
    im = paper(im)
    path = OUT / name
    im.quantize(colors=128, method=Image.Quantize.FASTOCTREE).save(path, optimize=True)
    print(name, path.stat().st_size, "bytes")

def rings(d, cx, cy, radii, stroke, width):
    for r in radii:
        d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=stroke,width=width)

def starburst(d,cx,cy,r1=19,r2=105,color=None,arms=10,width=23):
    for i in range(arms):
        angle=math.pi*2*i/arms
        d.line((cx+math.cos(angle)*r1,cy+math.sin(angle)*r1,
                cx+math.cos(angle)*r2,cy+math.sin(angle)*r2),
               fill=color or C["pink"],width=width)
    d.ellipse((cx-r1,cy-r1,cx+r1,cy+r1),fill=color or C["pink"])

def sticker(im, lines, xy, size, angle=0, bg=None, fg=None, pad=30, width=750):
    bg=bg or C["ink"];fg=fg or C["white"]
    height=pad*2 + int(size*1.16)*len(lines)
    layer=Image.new("RGBA",(width+34,height+34),(0,0,0,0))
    d=ImageDraw.Draw(layer)
    d.polygon(((15,18),(width+18,14),(width+28,height+20),(17,height+24)),fill=(0,0,0,190))
    d.polygon(((0,0),(width,0),(width,height),(0,height)),fill=bg)
    for j,line in enumerate(lines):
        write(d,(pad,pad+j*int(size*1.16)),line,size,fg,max_width=width-2*pad)
    layer=layer.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
    im.paste(layer,xy,layer)

def checker_disc(im,cx,cy,r,tile=48):
    w=h=r*2
    checker=Image.new("RGB",(w,h),C["white"])
    d=ImageDraw.Draw(checker)
    for j in range(math.ceil(h/tile)):
        for i in range(math.ceil(w/tile)):
            if (i+j)%2==0:
                d.rectangle((i*tile,j*tile,(i+1)*tile,(j+1)*tile),fill=C["ink"])
    mask=Image.new("L",(w,h),0)
    ImageDraw.Draw(mask).ellipse((0,0,w-1,h-1),fill=255)
    im.paste(checker,(cx-r,cy-r),mask)

def five_star(d,cx,cy,outer=130,inner=56,color=None,rotation=-math.pi/2):
    points=[]
    for i in range(10):
        angle=rotation+i*math.pi/5
        r=outer if i%2==0 else inner
        points.append((cx+r*math.cos(angle),cy+r*math.sin(angle)))
    d.polygon(points,fill=color or C["yellow"])

def hero():
    im=Image.new("RGB",(1200,760),C["sky"])
    d=ImageDraw.Draw(im)
    d.rectangle((0,0,1200,12),fill=C["pink"])
    d.rectangle((0,747,1200,760),fill=C["ink"])
    d.ellipse((585,22,1235,672),fill=C["yellow"])
    rings(d,910,347,[325,267,207,149,88,27],C["ink"],23)
    d.ellipse((1160,33,1173,46),fill=C["violet"])
    starburst(d,1095,100,15,65,C["pink"],8,16)
    write(d,(64,50),"SOY JUVENTUD JET / INSCRIPCIONES",26,C["ink"])
    # The celebratory word replaces the oversized 06, but stays within the left column.
    # Deliberate two-line typesetting gives the exclamation room to breathe on mobile.
    write(d,(55,183),"¡YEPEEEEE",104,C["pink"],shadow=(8,9,C["ink"]),max_width=490)
    write(d,(60,291),"iiiiii!",142,C["pink"],shadow=(9,10,C["ink"]),max_width=330)
    d.line([(43,670),(138,634),(214,651),(294,623),(374,636)],fill=C["ink"],width=5,joint="curve")
    sticker(im,["¡YA ESTÁS","DENTRO!"],(420,366),100,-5,C["ink"],C["white"],28,730)
    d=ImageDraw.Draw(im)
    d.arc((800,564,1100,727),0,174,fill=C["pink"],width=11)
    d.line([(814,686),(912,700),(1020,688),(1100,706)],fill=C["pink"],width=9,joint="curve")
    return im

def ticker():
    im=Image.new("RGB",(1200,146),C["blue"]);d=ImageDraw.Draw(im)
    d.rectangle((0,0,1200,6),fill=C["ink"])
    d.rectangle((0,140,1200,146),fill=C["ink"])
    write(d,(36,30),"06 SESIONES",64,C["ink"])
    starburst(d,468,74,4,18,C["ink"],4,6)
    write(d,(520,30),"03 MÓDULOS",64,C["ink"])
    starburst(d,973,74,4,18,C["ink"],4,6)
    write(d,(1010,46),"60 MIN",39,C["ink"])
    return im

def module_one():
    im=Image.new("RGB",(1200,385),C["lemon"]);d=ImageDraw.Draw(im)
    d.rectangle((0,0,1200,9),fill=C["pink"])
    write(d,(45,30),"01",174,C["ink"])
    write(d,(305,45),"MÓDULO 01 / 03",29,C["ink"])
    write(d,(305,101),"SER JOVEN",91,C["ink"],max_width=700)
    write(d,(305,200),"EN GUATEMALA",91,C["ink"],max_width=760)
    starburst(d,1080,151,24,95,C["pink"],9,27)
    d.arc((941,17,1185,310),193,351,fill=C["violet"],width=10)
    d.arc((971,35,1168,294),188,358,fill=C["violet"],width=7)
    d.line([(305,320),(932,320)],fill=C["ink"],width=3)
    return im

def module_two():
    im=Image.new("RGB",(1200,385),C["sky"]);d=ImageDraw.Draw(im)
    d.rectangle((0,0,1200,9),fill=C["violet"])
    write(d,(45,30),"02",174,C["ink"])
    write(d,(305,45),"MÓDULO 02 / 03",29,C["ink"])
    write(d,(305,105),"CIUDADANÍA",86,C["ink"],max_width=670)
    write(d,(305,201),"Y PARTICIPACIÓN",74,C["ink"],max_width=575)
    rings(d,1080,178,[150,113,77,40,9],C["ink"],14)
    d.polygon([(1010,235),(1180,278),(1104,304),(1083,360)],fill=C["ink"])
    d.polygon([(995,224),(1166,265),(1087,290),(1069,347)],fill=C["pink"])
    d.line([(305,320),(910,320)],fill=C["ink"],width=3)
    return im

def module_three():
    im=Image.new("RGB",(1200,385),"#f22c8d")
    checker_disc(im,1110,183,170,38)
    d=ImageDraw.Draw(im)
    d.rectangle((0,0,1200,9),fill=C["ink"])
    write(d,(45,30),"03",174,C["white"])
    write(d,(305,45),"MÓDULO 03 / 03",29,C["white"])
    write(d,(305,104),"JUVENTUDES Y",80,C["white"],max_width=610)
    write(d,(305,197),"PROCESOS ELECTORALES",67,C["white"],max_width=610)
    five_star(d,1045,283,82,36,C["yellow"])
    d.line([(305,320),(900,320)],fill=C["white"],width=3)
    return im

def outro():
    im=Image.new("RGB",(1200,490),C["green"])
    checker_disc(im,1060,224,245,45)
    d=ImageDraw.Draw(im)
    d.rectangle((0,0,1200,8),fill=C["ink"])
    write(d,(62,51),"04 / APRENDER TAMBIÉN ES COMPARTIR",27,C["white"])
    points=[(int(12+t*7.4),int(250+110*math.sin(t*.075))) for t in range(157)]
    d.line(points,fill=C["white"],width=9,joint="curve")
    write(d,(60,151),"SEIS SESIONES.",96,C["white"],shadow=(9,10,C["ink"]),max_width=700)
    write(d,(60,279),"TU VOZ.",124,C["yellow"],shadow=(9,10,C["ink"]),max_width=780)

    return im

if __name__=="__main__":
    for name,fn in [
        ("email-hero.png",hero),("email-divider.png",ticker),
        ("email-module-01.png",module_one),("email-module-02.png",module_two),
        ("email-module-03.png",module_three),("email-outro.png",outro),
    ]:
        save(fn(),name)
