from PIL import Image, ImageDraw, ImageFont
import glob
SAGE=(100,131,108); BG=(248,248,246); INK=(32,37,34)
font_path = (glob.glob('/usr/share/fonts/**/Inter*Bold*.[ot]tf', recursive=True) + glob.glob('/usr/share/fonts/**/*Sans*Bold*.ttf', recursive=True))[0]
def bez(p0, p1, p2, n=60):
    return [tuple((1-t)**2*p0[k] + 2*(1-t)*t*p1[k] + t*t*p2[k] for k in (0, 1)) for t in [i/n for i in range(n+1)]]
def icon(size, scale=1.0):
    """Six calendar dots above an open diary."""
    S=1024; im=Image.new('RGB',(S,S),BG); d=ImageDraw.Draw(im)
    f=lambda v: 512+(v-512)*scale
    DARK=(28,30,29); r=72*scale
    for row, y in zip([['i','s','i'], ['s','i','h']], [245, 425]):
        for fill, x in zip(row, [322, 512, 702]):
            box=[f(x)-r, f(y)-r, f(x)+r, f(y)+r]
            if fill=='h': d.pieslice(box,90,270,fill=DARK); d.pieslice(box,270,450,fill=SAGE)
            else: d.ellipse(box,fill=DARK if fill=='i' else SAGE)
    for side in (-1,1):
        X=lambda v: 512+side*v
        pts=bez((X(0),625),(X(180),545),(X(370),590))+bez((X(370),790),(X(180),750),(X(0),835))
        d.polygon([(f(x),f(y)) for x,y in pts],fill=SAGE)
    d.line([(512,f(622)),(512,f(838))],fill=BG,width=round(22*scale))
    return im.resize((size,size), Image.LANCZOS)
for name,size,scale in [('icon-192-v2',192,1),('icon-512-v2',512,1),('icon-maskable-512-v2',512,.82),('apple-touch-icon-v2',180,1),('favicon-v2',64,1.12)]:
    icon(size,scale).save(f'public/icons/{name}.png')
tags=[]
# (css width, css height, pixel ratio) of current iPhones
for w,h,r in [(320,568,2),(375,667,2),(414,896,2),(375,812,3),(390,844,3),(393,852,3),(402,874,3),(420,912,3),(428,926,3),(430,932,3),(440,956,3),(414,896,3)]:
    W,H=w*r,h*r; im=Image.new('RGB',(W,H),BG); d=ImageDraw.Draw(im)
    d.text((W/2,H/2),'HABIT.',font=ImageFont.truetype(font_path,int(34*r)),fill=INK,anchor='mm')
    im.save(f'public/splash/splash-{W}x{H}.png',optimize=True)
    tags.append(f'    <link rel="apple-touch-startup-image" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {r}) and (orientation: portrait)" href="./splash/splash-{W}x{H}.png" />')
open('index.html','w').write(f'''<!doctype html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#F8F8F6" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="HABIT." />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <title>HABIT.</title>
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" href="./icons/favicon-v2.png" />
    <link rel="apple-touch-icon" href="./icons/apple-touch-icon-v2.png" />
{chr(10).join(tags)}
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
''')
